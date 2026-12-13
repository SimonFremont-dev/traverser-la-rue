//nolint:exhaustruct,exhaustruct_v5 // test fixtures use partial struct literals
package service

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/models"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/repository"
)

// newTestService creates a service backed by a temporary SQLite database
// (no PostgreSQL skills dictionary, which is optional).
func newTestService(t *testing.T) *Service {
	t.Helper()

	dbPath := filepath.Join(t.TempDir(), "test.db")
	repo, err := repository.NewSQLiteRepository(dbPath)
	if err != nil {
		t.Fatalf("failed to create test repository: %v", err)
	}
	t.Cleanup(func() { _ = repo.Close() })

	return NewService(repo, nil)
}

// seedProfile creates a profile with experience, education, project and skills.
func seedProfile(t *testing.T, s *Service) *models.Profile {
	t.Helper()

	profile := &models.Profile{
		Name:  "Jane Doe",
		Email: "jane@example.com",
		Experience: []models.ProfileExperience{
			{Company: "Acme", Position: "Backend Dev", StartDate: "2020-01", EndDate: "2023-01", Description: "Built APIs"},
			{Company: "Globex", Position: "Senior Dev", StartDate: "2023-02", Current: true},
		},
		Education: []models.ProfileEducation{
			{Institution: "MIT", Degree: "MSc", FieldOfStudy: "CS", StartDate: "2015", EndDate: "2017"},
		},
		Projects: []models.Project{
			{Name: "CV Builder", Description: "This app", StartDate: "2024-01"},
		},
		CustomSkills: []models.CustomSkill{
			{Name: "Go", Proficiency: "Expert", YearsExperience: 5},
			{Name: "Docker"},
		},
	}
	if err := s.CreateProfile(profile); err != nil {
		t.Fatalf("failed to create profile: %v", err)
	}
	return profile
}

func TestMatchProfileToKeywordsCommonSkills(t *testing.T) {
	s := newTestService(t)
	profile := seedProfile(t, s)

	// Link a db skill to the first experience
	exp := &models.ProfileExperience{Company: "Tmp", Position: "Dev", StartDate: "2024-01"}
	if err := s.repo.AddExperience(profile.ID, exp); err != nil {
		t.Fatalf("AddExperience failed: %v", err)
	}
	if err := s.repo.LinkSkillToEntity("experience", exp.ID, models.SkillRef{ID: 9, Name: "Kubernetes", Source: "db"}); err != nil {
		t.Fatalf("LinkSkillToEntity failed: %v", err)
	}
	// Reload profile to get assigned custom skill IDs, then link "Go" to the experience
	full, err := s.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}
	goSkill := full.CustomSkills[0] // "Go"
	if err := s.repo.LinkSkillToEntity("experience", exp.ID, models.SkillRef{ID: goSkill.ID, Name: goSkill.Name, Source: "custom"}); err != nil {
		t.Fatalf("LinkSkillToEntity Go failed: %v", err)
	}

	resp, err := s.MatchProfileToKeywords(profile.ID, []string{"go", "Kubernetes", "Rust"})
	if err != nil {
		t.Fatalf("MatchProfileToKeywords failed: %v", err)
	}

	if len(resp.CommonSkills) != 2 {
		t.Fatalf("expected 2 common skills, got %+v", resp.CommonSkills)
	}
	byName := map[string]models.SkillRef{}
	for _, cs := range resp.CommonSkills {
		byName[cs.Name] = cs
	}
	if got := byName["Go"]; got.Source != "custom" || got.ID == 0 {
		t.Errorf("unexpected common skill for Go: %+v", got)
	}
	if got := byName["Kubernetes"]; got.Source != "db" || got.ID != 9 {
		t.Errorf("unexpected common skill for Kubernetes: %+v", got)
	}
}

func TestMatchProfileToKeywordsIncludesEntityLinkedSkills(t *testing.T) {
	s := newTestService(t)
	profile := seedProfile(t, s)

	// Link a DB dictionary skill (e.g. Java) to an experience — this is how
	// skills added from the SkillPanel dropdown are stored.
	exp := &models.ProfileExperience{Company: "Tmp", Position: "Dev", StartDate: "2024-01"}
	if err := s.repo.AddExperience(profile.ID, exp); err != nil {
		t.Fatalf("AddExperience failed: %v", err)
	}
	if err := s.repo.LinkSkillToEntity("experience", exp.ID, models.SkillRef{ID: 42, Name: "Java", Source: "db"}); err != nil {
		t.Fatalf("LinkSkillToEntity failed: %v", err)
	}

	resp, err := s.MatchProfileToKeywords(profile.ID, []string{"java", "rust"})
	if err != nil {
		t.Fatalf("MatchProfileToKeywords failed: %v", err)
	}

	matchedNames := map[string]bool{}
	for _, ms := range resp.MatchedSkills {
		matchedNames[strings.ToLower(ms.SkillName)] = true
	}
	if !matchedNames["java"] {
		t.Errorf("expected java in matched skills, got %+v", resp.MatchedSkills)
	}
	if len(resp.UnmatchedKeywords) != 1 || resp.UnmatchedKeywords[0] != "rust" {
		t.Errorf("expected [rust] unmatched, got %+v", resp.UnmatchedKeywords)
	}
}

func TestExportResume(t *testing.T) {
	s := newTestService(t)
	profile := seedProfile(t, s)

	// Add a linked skill to the first experience for content checks
	got, err := s.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}
	expID := got.Experience[0].ID
	if err := s.repo.LinkSkillToEntity("experience", expID, models.SkillRef{ID: 1, Name: "Go", Source: "custom"}); err != nil {
		t.Fatalf("LinkSkillToEntity failed: %v", err)
	}

	req := &models.ExportRequest{
		ProfileID:             profile.ID,
		SelectedExperienceIDs: []int{expID}, // only the first experience
		SelectedEducationIDs:  nil,          // nil = all
		SelectedProjectIDs:    []int{},      // empty non-nil = none
		Keywords:              []string{"Go"},
	}

	resp, err := s.ExportResume(req)
	if err != nil {
		t.Fatalf("ExportResume failed: %v", err)
	}
	if resp.ProfileID != profile.ID {
		t.Errorf("unexpected profile ID: %d", resp.ProfileID)
	}

	content := resp.Content

	// Sections must appear in order: EXPERIENCE, EDUCATION, PROJECTS
	idxExp := strings.Index(content, "EXPERIENCE")
	idxEdu := strings.Index(content, "EDUCATION")
	idxProj := strings.Index(content, "PROJECTS")
	if idxExp == -1 || idxEdu == -1 || idxProj == -1 {
		t.Fatalf("missing sections in content:\n%s", content)
	}
	if idxExp >= idxEdu || idxEdu >= idxProj {
		t.Errorf("sections out of order (exp=%d edu=%d proj=%d):\n%s", idxExp, idxEdu, idxProj, content)
	}

	// Only the selected experience is exported
	if !strings.Contains(content, "Acme") {
		t.Errorf("expected selected experience (Acme) in content:\n%s", content)
	}
	if strings.Contains(content, "Globex") {
		t.Errorf("did not expect unselected experience (Globex) in content:\n%s", content)
	}

	// Education is included (nil selection = all)
	if !strings.Contains(content, "MIT") {
		t.Errorf("expected education (MIT) in content:\n%s", content)
	}

	// Projects excluded (empty selection)
	if strings.Contains(content, "CV Builder") {
		t.Errorf("did not expect projects in content:\n%s", content)
	}

	// Linked skill of the exported experience shows up
	if !strings.Contains(content, "Go") {
		t.Errorf("expected linked skill Go in content:\n%s", content)
	}
}

func TestExportResumeAllWhenNoSelection(t *testing.T) {
	s := newTestService(t)
	profile := seedProfile(t, s)

	resp, err := s.ExportResume(&models.ExportRequest{ProfileID: profile.ID})
	if err != nil {
		t.Fatalf("ExportResume failed: %v", err)
	}
	for _, want := range []string{"Acme", "Globex", "MIT", "CV Builder"} {
		if !strings.Contains(resp.Content, want) {
			t.Errorf("expected %q in content:\n%s", want, resp.Content)
		}
	}
}

func TestSearchSkillsWithoutSQLRepo(t *testing.T) {
	s := newTestService(t)

	skills, err := s.SearchSkills("go")
	if err != nil {
		t.Fatalf("SearchSkills failed: %v", err)
	}
	if len(skills) != 0 {
		t.Errorf("expected empty result without SQL repo, got %+v", skills)
	}
}

func TestEntityCRUDService(t *testing.T) {
	s := newTestService(t)
	profile := seedProfile(t, s)

	exp := &models.ProfileExperience{Company: "NewCo", Position: "Dev", StartDate: "2024-01"}
	if err := s.AddExperience(profile.ID, exp); err != nil {
		t.Fatalf("AddExperience failed: %v", err)
	}
	if err := s.LinkEntitySkill("experience", exp.ID, models.SkillRef{ID: 3, Name: "Go", Source: "db"}); err != nil {
		t.Fatalf("LinkEntitySkill failed: %v", err)
	}

	got, err := s.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}
	found := false
	for _, e := range got.Experience {
		if e.ID == exp.ID {
			found = true
			if len(e.Skills) != 1 || e.Skills[0].Name != "Go" {
				t.Errorf("unexpected skills on new experience: %+v", e.Skills)
			}
		}
	}
	if !found {
		t.Error("new experience not found in profile")
	}

	if err := s.UnlinkEntitySkill("experience", exp.ID, 3, "db"); err != nil {
		t.Fatalf("UnlinkEntitySkill failed: %v", err)
	}
	if err := s.DeleteExperience(profile.ID, exp.ID); err != nil {
		t.Fatalf("DeleteExperience failed: %v", err)
	}

	got, err = s.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}
	for _, e := range got.Experience {
		if e.ID == exp.ID {
			t.Error("experience should have been deleted")
		}
	}
}

func TestExtractKeywordsIncludesCustomSkills(t *testing.T) {
	s := newTestService(t)
	profile := seedProfile(t, s)

	// seedProfile adds custom skills "Go" and "Docker".
	// Without profileID, only DB dictionary names are candidates (empty here).
	kws, err := s.ExtractKeywords("I use Go and Docker daily", 0)
	if err != nil {
		t.Fatalf("ExtractKeywords failed: %v", err)
	}
	if len(kws) != 0 {
		t.Errorf("expected no keywords without profileID (no DB skills), got %v", kws)
	}

	// With profileID, custom skill names are candidates and should be detected.
	kws, err = s.ExtractKeywords("I use Go and Docker daily", profile.ID)
	if err != nil {
		t.Fatalf("ExtractKeywords failed: %v", err)
	}
	found := map[string]bool{}
	for _, kw := range kws {
		found[kw] = true
	}
	if !found["Go"] {
		t.Errorf("expected Go in extracted keywords, got %v", kws)
	}
	if !found["Docker"] {
		t.Errorf("expected Docker in extracted keywords, got %v", kws)
	}
}

func TestExtractKeywordsCustomSkillNotInText(t *testing.T) {
	s := newTestService(t)
	profile := seedProfile(t, s)

	// Text does not mention any custom skill — should return empty.
	kws, err := s.ExtractKeywords("I love cooking and gardening", profile.ID)
	if err != nil {
		t.Fatalf("ExtractKeywords failed: %v", err)
	}
	if len(kws) != 0 {
		t.Errorf("expected no keywords, got %v", kws)
	}
}

func TestDetectionOnlySkillExtractedButNotMatched(t *testing.T) {
	s := newTestService(t)
	profile := seedProfile(t, s)

	// Add a detection-only custom skill (as if from offer text selection)
	detectionSkill := &models.CustomSkill{Name: "Terraform", DetectionOnly: true}
	if err := s.repo.AddCustomSkill(profile.ID, detectionSkill); err != nil {
		t.Fatalf("AddCustomSkill failed: %v", err)
	}

	// Extraction should detect Terraform (all custom skill names are candidates)
	kws, err := s.ExtractKeywords("We use Terraform and Go", profile.ID)
	if err != nil {
		t.Fatalf("ExtractKeywords failed: %v", err)
	}
	found := map[string]bool{}
	for _, kw := range kws {
		found[kw] = true
	}
	if !found["Terraform"] {
		t.Errorf("expected Terraform detected in extraction, got %v", kws)
	}
	if !found["Go"] {
		t.Errorf("expected Go detected in extraction, got %v", kws)
	}

	// Link Go to an experience so it is entity-backed and matchable
	exp := &models.ProfileExperience{Company: "Tmp", Position: "Dev", StartDate: "2024-01"}
	if err := s.repo.AddExperience(profile.ID, exp); err != nil {
		t.Fatalf("AddExperience failed: %v", err)
	}
	goSkill := profile.CustomSkills[0] // "Go"
	if err := s.repo.LinkSkillToEntity("experience", exp.ID, models.SkillRef{ID: goSkill.ID, Name: goSkill.Name, Source: "custom"}); err != nil {
		t.Fatalf("LinkSkillToEntity Go failed: %v", err)
	}

	// Matching: Go should match (entity-linked), Terraform should NOT (detection-only, not linked)
	resp, err := s.MatchProfileToKeywords(profile.ID, []string{"Terraform", "Go"})
	if err != nil {
		t.Fatalf("MatchProfileToKeywords failed: %v", err)
	}
	matched := map[string]bool{}
	for _, ms := range resp.MatchedSkills {
		matched[strings.ToLower(ms.SkillName)] = true
	}
	if !matched["go"] {
		t.Errorf("expected Go matched, got %+v", resp.MatchedSkills)
	}
	if matched["terraform"] {
		t.Errorf("Terraform is detection-only, should NOT be matched, got %+v", resp.MatchedSkills)
	}
	if len(resp.UnmatchedKeywords) != 1 || resp.UnmatchedKeywords[0] != "Terraform" {
		t.Errorf("expected [Terraform] unmatched, got %v", resp.UnmatchedKeywords)
	}
}

func TestCreateCustomSkillDetectionOnlyIdempotent(t *testing.T) {
	s := newTestService(t)
	profile := seedProfile(t, s)

	// First creation as detection-only succeeds
	skill := &models.CustomSkill{Name: "RabbitMQ", DetectionOnly: true}
	if err := s.CreateCustomSkill(profile.ID, skill); err != nil {
		t.Fatalf("first CreateCustomSkill failed: %v", err)
	}

	// Second creation with detection_only=true is idempotent (no error)
	skill2 := &models.CustomSkill{Name: "RabbitMQ", DetectionOnly: true}
	if err := s.CreateCustomSkill(profile.ID, skill2); err != nil {
		t.Errorf("idempotent CreateCustomSkill should not fail, got: %v", err)
	}

	// Non-detection-only duplicate still errors
	skill3 := &models.CustomSkill{Name: "RabbitMQ"}
	if err := s.CreateCustomSkill(profile.ID, skill3); err == nil {
		t.Error("non-detection-only duplicate should fail with errSkillAlreadyExists")
	}
}

func TestStandaloneSkillsDoNotMatchOnlyEntityLinked(t *testing.T) {
	s := newTestService(t)
	profile := seedProfile(t, s)

	// seedProfile adds custom skills "Go" and "Docker" but does NOT link them
	// to any entity. They should NOT match.
	resp, err := s.MatchProfileToKeywords(profile.ID, []string{"Go", "Docker"})
	if err != nil {
		t.Fatalf("MatchProfileToKeywords failed: %v", err)
	}
	if len(resp.MatchedSkills) != 0 {
		t.Errorf("standalone custom skills should NOT match, got %+v", resp.MatchedSkills)
	}
	if len(resp.UnmatchedKeywords) != 2 {
		t.Errorf("expected both Go and Docker unmatched, got %v", resp.UnmatchedKeywords)
	}

	// Now link Go to an experience — it should match
	exp := &models.ProfileExperience{Company: "Tmp", Position: "Dev", StartDate: "2024-01"}
	if err := s.repo.AddExperience(profile.ID, exp); err != nil {
		t.Fatalf("AddExperience failed: %v", err)
	}
	goSkill := profile.CustomSkills[0] // "Go"
	if err := s.repo.LinkSkillToEntity("experience", exp.ID, models.SkillRef{ID: goSkill.ID, Name: goSkill.Name, Source: "custom"}); err != nil {
		t.Fatalf("LinkSkillToEntity failed: %v", err)
	}

	resp, err = s.MatchProfileToKeywords(profile.ID, []string{"Go", "Docker"})
	if err != nil {
		t.Fatalf("MatchProfileToKeywords failed: %v", err)
	}
	matched := map[string]bool{}
	for _, ms := range resp.MatchedSkills {
		matched[strings.ToLower(ms.SkillName)] = true
	}
	if !matched["go"] {
		t.Errorf("entity-linked Go should match, got %+v", resp.MatchedSkills)
	}
	if matched["docker"] {
		t.Errorf("standalone Docker should NOT match, got %+v", resp.MatchedSkills)
	}
	if len(resp.UnmatchedKeywords) != 1 || resp.UnmatchedKeywords[0] != "Docker" {
		t.Errorf("expected [Docker] unmatched, got %v", resp.UnmatchedKeywords)
	}
}

func TestListTemplatesSeedsDefault(t *testing.T) {
	dir := t.TempDir()
	repo, err := repository.NewSQLiteRepository(filepath.Join(dir, "test.db"))
	if err != nil {
		t.Fatalf("repo: %v", err)
	}
	t.Cleanup(func() { _ = repo.Close() })

	svc := NewServiceWithStorage(repo, nil, filepath.Join(dir, "data"), filepath.Join(dir, "output"))

	templates, err := svc.ListTemplates()
	if err != nil {
		t.Fatalf("ListTemplates: %v", err)
	}
	if len(templates) != 1 {
		t.Fatalf("expected 1 seeded default template, got %d", len(templates))
	}
	if templates[0].Name != "Default" || templates[0].Format != "docx" {
		t.Fatalf("unexpected default template: %+v", templates[0])
	}
	if templates[0].TagCount == 0 {
		t.Fatal("expected tag_count > 0 for the default template")
	}
	if _, err := os.Stat(templates[0].FilePath); err != nil {
		t.Fatalf("default template file not written: %v", err)
	}

	// Second call must not duplicate the seed.
	templates, err = svc.ListTemplates()
	if err != nil {
		t.Fatalf("ListTemplates: %v", err)
	}
	if len(templates) != 1 {
		t.Fatalf("expected still 1 template, got %d", len(templates))
	}
}
