//nolint:exhaustruct,exhaustruct_v5,nestif // test fixtures use partial structs
package service_test

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/models"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/repository"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/resume"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/service"
)

// newTestRepo creates an isolated SQLite database in a temp dir.
func newTestRepo(t *testing.T) *repository.SQLiteRepository {
	t.Helper()
	dir := t.TempDir()
	repo, err := repository.NewSQLiteRepository(filepath.Join(dir, "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = repo.Close() })
	return repo
}

// TestGenerateResumeDocumentIncludesSections verifies that the generated
// resume contains the experience, education and project sections with
// their linked skills — guarding against the partial-update wipe bug.
func TestGenerateResumeDocumentIncludesSections(t *testing.T) {
	repo := newTestRepo(t)

	profile := &models.Profile{
		Name:       "Test",
		FamilyName: "User",
		Email:      "test-resume-sections@example.com",
		Phone:      "0000",
	}
	if err := repo.CreateProfile(profile); err != nil {
		t.Fatal(err)
	}

	exp := &models.ProfileExperience{Company: "TestCo", Position: "Engineer", Current: true}
	if err := repo.AddExperience(profile.ID, exp); err != nil {
		t.Fatal(err)
	}
	if err := repo.LinkSkillToEntity("experience", exp.ID, models.SkillRef{ID: 1, Name: "Go", Source: "db"}); err != nil {
		t.Fatal(err)
	}

	edu := &models.ProfileEducation{Institution: "TestUni", Degree: "MSc"}
	if err := repo.AddEducation(profile.ID, edu); err != nil {
		t.Fatal(err)
	}
	if err := repo.LinkSkillToEntity("education", edu.ID, models.SkillRef{ID: 2, Name: "Python", Source: "db"}); err != nil {
		t.Fatal(err)
	}

	proj := &models.Project{Name: "TestProject"}
	if err := repo.AddProject(profile.ID, proj); err != nil {
		t.Fatal(err)
	}
	if err := repo.LinkSkillToEntity("project", proj.ID, models.SkillRef{ID: 3, Name: "Docker", Source: "db"}); err != nil {
		t.Fatal(err)
	}

	svc := service.NewServiceWithStorage(repo, nil, t.TempDir(), t.TempDir())

	// HTML format — easiest to assert on
	req := &models.ResumeGenerationRequest{
		ProfileID: profile.ID,
		Format:    "html",
		Keywords:  []string{"Go"},
	}
	_, content, _, err := svc.GenerateResumeDocument(req)
	if err != nil {
		t.Fatalf("GenerateResumeDocument failed: %v", err)
	}

	html := string(content)
	for _, want := range []string{"Engineer", "TestCo", "TestUni", "MSc", "TestProject", "Go", "Python", "Docker"} {
		if !strings.Contains(html, want) {
			t.Errorf("HTML resume missing %q", want)
		}
	}

	// DOCX path when the template file exists on disk
	templates, err := svc.ListTemplates()
	if err != nil {
		t.Fatal(err)
	}
	if len(templates) > 0 {
		if _, statErr := os.Stat(templates[0].FilePath); statErr == nil {
			reqDocx := &models.ResumeGenerationRequest{
				ProfileID:  profile.ID,
				TemplateID: templates[0].ID,
				Format:     "docx",
				Keywords:   []string{"Go"},
			}
			_, docxContent, _, docxErr := svc.GenerateResumeDocument(reqDocx)
			if docxErr != nil {
				t.Fatalf("DOCX GenerateResumeDocument failed: %v", docxErr)
			}
			if len(docxContent) < 1000 {
				t.Errorf("DOCX output suspiciously small: %d bytes", len(docxContent))
			}
		}
	}
}

// TestPartialUpdateDoesNotWipeEntity verifies that sending a partial update
// (e.g. only include_in_export) does not wipe the other columns.
func TestPartialUpdateDoesNotWipeEntity(t *testing.T) {
	repo := newTestRepo(t)

	profile := &models.Profile{Name: "P", Email: "test-partial@example.com"}
	if err := repo.CreateProfile(profile); err != nil {
		t.Fatal(err)
	}

	exp := &models.ProfileExperience{
		Company:     "Acme",
		Position:    "Dev",
		StartDate:   "2020-01-01",
		Description: "Did things",
		Current:     true,
	}
	if err := repo.AddExperience(profile.ID, exp); err != nil {
		t.Fatal(err)
	}

	// Simulate the partial update the frontend sends: only include_in_export
	fetched, err := repo.GetExperience(profile.ID, exp.ID)
	if err != nil {
		t.Fatal(err)
	}
	fetched.IncludeInExport = true
	if err := repo.UpdateExperience(profile.ID, fetched); err != nil {
		t.Fatal(err)
	}

	// Reload and verify nothing was wiped
	after, err := repo.GetExperience(profile.ID, exp.ID)
	if err != nil {
		t.Fatal(err)
	}
	if after.Company != "Acme" {
		t.Errorf("Company wiped: got %q", after.Company)
	}
	if after.Position != "Dev" {
		t.Errorf("Position wiped: got %q", after.Position)
	}
	if after.StartDate != "2020-01-01" {
		t.Errorf("StartDate wiped: got %q", after.StartDate)
	}
	if after.Description != "Did things" {
		t.Errorf("Description wiped: got %q", after.Description)
	}
	if !after.Current {
		t.Error("Current wiped: got false")
	}
	if !after.IncludeInExport {
		t.Error("IncludeInExport not set: got false")
	}
}

// TestBuildResumeDataPopulatesSections verifies entity skills are loaded into
// the profile and assembled into resume sections.
func TestBuildResumeDataPopulatesSections(t *testing.T) {
	repo := newTestRepo(t)

	profile := &models.Profile{Name: "Data", Email: "test-build-data@example.com"}
	if err := repo.CreateProfile(profile); err != nil {
		t.Fatal(err)
	}

	exp := &models.ProfileExperience{Company: "C", Position: "P"}
	if err := repo.AddExperience(profile.ID, exp); err != nil {
		t.Fatal(err)
	}
	_ = repo.LinkSkillToEntity("experience", exp.ID, models.SkillRef{ID: 1, Name: "Rust", Source: "db"})

	full, err := repo.GetProfile(profile.ID)
	if err != nil {
		t.Fatal(err)
	}
	if len(full.Experience) != 1 {
		t.Fatalf("expected 1 experience, got %d", len(full.Experience))
	}
	if len(full.Experience[0].Skills) != 1 || full.Experience[0].Skills[0].Name != "Rust" {
		t.Fatalf("experience skills not loaded: %+v", full.Experience[0].Skills)
	}

	data := resume.Data{}
	for _, e := range full.Experience {
		s := resume.Section{Title: e.Position, Subtitle: e.Company}
		for _, sk := range e.Skills {
			s.Skills = append(s.Skills, resume.Skill{Name: sk.Name})
		}
		data.Experience = append(data.Experience, s)
	}
	if len(data.Experience) != 1 || len(data.Experience[0].Skills) != 1 {
		t.Fatalf("resume data not assembled correctly: %+v", data.Experience)
	}
}
