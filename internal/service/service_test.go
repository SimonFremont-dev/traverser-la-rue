//nolint:exhaustruct,exhaustruct_v5 // test fixtures use partial struct literals
package service

import (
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
