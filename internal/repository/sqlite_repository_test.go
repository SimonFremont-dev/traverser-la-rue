//nolint:exhaustruct,exhaustruct_v5 // test fixtures use partial struct literals
package repository

import (
	"path/filepath"
	"testing"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/models"
)

// newTestRepo creates a SQLite repository backed by a temporary file.
func newTestRepo(t *testing.T) *SQLiteRepository {
	t.Helper()

	dbPath := filepath.Join(t.TempDir(), "test.db")
	repo, err := NewSQLiteRepository(dbPath)
	if err != nil {
		t.Fatalf("failed to create test repository: %v", err)
	}
	t.Cleanup(func() { _ = repo.Close() })

	return repo
}

// createTestProfile inserts a bare profile and returns it.
func createTestProfile(t *testing.T, repo *SQLiteRepository) *models.Profile {
	t.Helper()

	profile := &models.Profile{Name: "Jane Doe", Email: "jane@example.com"}
	if err := repo.CreateProfile(profile); err != nil {
		t.Fatalf("failed to create profile: %v", err)
	}
	return profile
}

func TestProjectCRUD(t *testing.T) {
	repo := newTestRepo(t)
	profile := createTestProfile(t, repo)

	project := &models.Project{
		Name:        "CV Builder",
		Description: "A CV builder app",
		StartDate:   "2024-01",
		EndDate:     "2024-06",
	}
	if err := repo.AddProject(profile.ID, project); err != nil {
		t.Fatalf("AddProject failed: %v", err)
	}
	if project.ID == 0 {
		t.Fatal("expected project ID to be set after AddProject")
	}

	// Update
	project.Description = "An awesome CV builder app"
	project.EndDate = ""
	if err := repo.UpdateProject(profile.ID, project); err != nil {
		t.Fatalf("UpdateProject failed: %v", err)
	}

	got, err := repo.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}
	if len(got.Projects) != 1 {
		t.Fatalf("expected 1 project, got %d", len(got.Projects))
	}
	if got.Projects[0].Description != "An awesome CV builder app" {
		t.Errorf("unexpected description: %q", got.Projects[0].Description)
	}
	if got.Projects[0].Name != "CV Builder" {
		t.Errorf("unexpected name: %q", got.Projects[0].Name)
	}

	// Delete
	if err := repo.DeleteProject(profile.ID, project.ID); err != nil {
		t.Fatalf("DeleteProject failed: %v", err)
	}
	got, err = repo.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}
	if len(got.Projects) != 0 {
		t.Fatalf("expected 0 projects after delete, got %d", len(got.Projects))
	}
}

func TestExperienceEducationCRUD(t *testing.T) {
	repo := newTestRepo(t)
	profile := createTestProfile(t, repo)

	// Experience
	exp := &models.ProfileExperience{
		Company:   "Acme",
		Position:  "Engineer",
		StartDate: "2020-01",
		Current:   true,
	}
	if err := repo.AddExperience(profile.ID, exp); err != nil {
		t.Fatalf("AddExperience failed: %v", err)
	}
	if exp.ID == 0 {
		t.Fatal("expected experience ID to be set")
	}

	exp.Position = "Senior Engineer"
	if err := repo.UpdateExperience(profile.ID, exp); err != nil {
		t.Fatalf("UpdateExperience failed: %v", err)
	}

	// Education
	edu := &models.ProfileEducation{
		Institution:  "MIT",
		Degree:       "MSc",
		FieldOfStudy: "CS",
	}
	if err := repo.AddEducation(profile.ID, edu); err != nil {
		t.Fatalf("AddEducation failed: %v", err)
	}
	if edu.ID == 0 {
		t.Fatal("expected education ID to be set")
	}

	edu.Degree = "PhD"
	if err := repo.UpdateEducation(profile.ID, edu); err != nil {
		t.Fatalf("UpdateEducation failed: %v", err)
	}

	got, err := repo.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}
	if len(got.Experience) != 1 || got.Experience[0].Position != "Senior Engineer" {
		t.Errorf("unexpected experience: %+v", got.Experience)
	}
	if len(got.Education) != 1 || got.Education[0].Degree != "PhD" {
		t.Errorf("unexpected education: %+v", got.Education)
	}

	// Delete
	if err := repo.DeleteExperience(profile.ID, exp.ID); err != nil {
		t.Fatalf("DeleteExperience failed: %v", err)
	}
	if err := repo.DeleteEducation(profile.ID, edu.ID); err != nil {
		t.Fatalf("DeleteEducation failed: %v", err)
	}

	got, err = repo.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}
	if len(got.Experience) != 0 || len(got.Education) != 0 {
		t.Errorf("expected empty experience/education, got %+v / %+v", got.Experience, got.Education)
	}
}

func TestEntitySkillLinks(t *testing.T) {
	repo := newTestRepo(t)
	profile := createTestProfile(t, repo)

	exp := &models.ProfileExperience{Company: "Acme", Position: "Dev", StartDate: "2020-01"}
	if err := repo.AddExperience(profile.ID, exp); err != nil {
		t.Fatalf("AddExperience failed: %v", err)
	}
	edu := &models.ProfileEducation{Institution: "MIT", Degree: "MSc"}
	if err := repo.AddEducation(profile.ID, edu); err != nil {
		t.Fatalf("AddEducation failed: %v", err)
	}
	project := &models.Project{Name: "Proj"}
	if err := repo.AddProject(profile.ID, project); err != nil {
		t.Fatalf("AddProject failed: %v", err)
	}

	dbSkill := models.SkillRef{ID: 42, Name: "Go", Source: "db"}
	customSkill := models.SkillRef{ID: 7, Name: "Rustlings", Source: "custom"}

	for _, tc := range []struct {
		entityType string
		entityID   int
	}{
		{"experience", exp.ID},
		{"education", edu.ID},
		{"project", project.ID},
	} {
		if err := repo.LinkSkillToEntity(tc.entityType, tc.entityID, dbSkill); err != nil {
			t.Fatalf("LinkSkillToEntity(%s) failed: %v", tc.entityType, err)
		}
		if err := repo.LinkSkillToEntity(tc.entityType, tc.entityID, customSkill); err != nil {
			t.Fatalf("LinkSkillToEntity custom(%s) failed: %v", tc.entityType, err)
		}
	}

	got, err := repo.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}

	assertSkills := func(skills []models.SkillRef, label string) {
		t.Helper()
		if len(skills) != 2 {
			t.Fatalf("%s: expected 2 skills, got %d (%+v)", label, len(skills), skills)
		}
		names := map[string]models.SkillRef{}
		for _, s := range skills {
			names[s.Name] = s
		}
		if names["Go"].Source != "db" || names["Go"].ID != 42 {
			t.Errorf("%s: unexpected db skill ref: %+v", label, names["Go"])
		}
		if names["Rustlings"].Source != "custom" || names["Rustlings"].ID != 7 {
			t.Errorf("%s: unexpected custom skill ref: %+v", label, names["Rustlings"])
		}
	}

	assertSkills(got.Experience[0].Skills, "experience")
	assertSkills(got.Education[0].Skills, "education")
	assertSkills(got.Projects[0].Skills, "project")

	// Unlink one skill from the experience
	if err := repo.UnlinkSkillFromEntity("experience", exp.ID, dbSkill.ID, dbSkill.Source); err != nil {
		t.Fatalf("UnlinkSkillFromEntity failed: %v", err)
	}

	got, err = repo.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}
	if len(got.Experience[0].Skills) != 1 || got.Experience[0].Skills[0].Name != "Rustlings" {
		t.Errorf("unexpected experience skills after unlink: %+v", got.Experience[0].Skills)
	}
	// Other entities keep their links
	if len(got.Projects[0].Skills) != 2 {
		t.Errorf("project skills should be untouched, got %+v", got.Projects[0].Skills)
	}

	// Deleting an entity removes its skill links
	if err := repo.DeleteProject(profile.ID, project.ID); err != nil {
		t.Fatalf("DeleteProject failed: %v", err)
	}
	links, err := repo.GetEntitySkills("project", project.ID)
	if err != nil {
		t.Fatalf("GetEntitySkills failed: %v", err)
	}
	if len(links) != 0 {
		t.Errorf("expected no skill links after project deletion, got %+v", links)
	}
}

func TestDeleteCustomSkill(t *testing.T) {
	repo := newTestRepo(t)
	profile := createTestProfile(t, repo)

	skill := &models.CustomSkill{Name: "Kubernetes"}
	if err := repo.AddCustomSkill(profile.ID, skill); err != nil {
		t.Fatalf("AddCustomSkill failed: %v", err)
	}

	skills, err := repo.GetProfileCustomSkills(profile.ID)
	if err != nil || len(skills) != 1 {
		t.Fatalf("expected 1 custom skill, got %v, err=%v", skills, err)
	}

	if err := repo.DeleteCustomSkill(profile.ID, skills[0].ID); err != nil {
		t.Fatalf("DeleteCustomSkill failed: %v", err)
	}

	skills, err = repo.GetProfileCustomSkills(profile.ID)
	if err != nil {
		t.Fatalf("GetProfileCustomSkills failed: %v", err)
	}
	if len(skills) != 0 {
		t.Fatalf("expected 0 custom skills after delete, got %+v", skills)
	}
}

func TestCreateProfileWithProjects(t *testing.T) {
	repo := newTestRepo(t)

	profile := &models.Profile{
		Name:  "John",
		Email: "john@example.com",
		Projects: []models.Project{
			{Name: "Alpha", Description: "first", StartDate: "2023-01"},
			{Name: "Beta"},
		},
		Experience: []models.ProfileExperience{
			{Company: "Acme", Position: "Dev", StartDate: "2019-01", EndDate: "2023-01"},
		},
	}
	if err := repo.CreateProfile(profile); err != nil {
		t.Fatalf("CreateProfile failed: %v", err)
	}

	got, err := repo.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}
	if len(got.Projects) != 2 {
		t.Fatalf("expected 2 projects, got %d", len(got.Projects))
	}
	if got.Projects[0].Name != "Alpha" || got.Projects[1].Name != "Beta" {
		t.Errorf("unexpected projects: %+v", got.Projects)
	}
	if len(got.Experience) != 1 || got.Experience[0].Company != "Acme" {
		t.Errorf("unexpected experience: %+v", got.Experience)
	}
}

// TestUpdateProfilePreservesNestedData is a regression test: calling
// UpdateProfile with only scalar fields must NOT delete experiences,
// education, projects, or skills.
func TestUpdateProfilePreservesNestedData(t *testing.T) {
	repo := newTestRepo(t)
	profile := createTestProfile(t, repo)

	// Add nested data via dedicated CRUD endpoints
	exp := &models.ProfileExperience{
		Company:   "Acme",
		Position:  "Engineer",
		StartDate: "2020-01",
		Current:   true,
	}
	if err := repo.AddExperience(profile.ID, exp); err != nil {
		t.Fatalf("AddExperience failed: %v", err)
	}

	edu := &models.ProfileEducation{
		Institution: "MIT",
		Degree:      "BS",
		StartDate:   "2016-09",
		EndDate:     "2020-06",
	}
	if err := repo.AddEducation(profile.ID, edu); err != nil {
		t.Fatalf("AddEducation failed: %v", err)
	}

	proj := &models.Project{Name: "CV Builder", StartDate: "2024-01"}
	if err := repo.AddProject(profile.ID, proj); err != nil {
		t.Fatalf("AddProject failed: %v", err)
	}

	// Simulate the frontend Save button: only scalar fields, no nested data
	update := &models.Profile{
		ID:    profile.ID,
		Name:  "Jane Doe Updated",
		Email: "jane@example.com",
	}
	if err := repo.UpdateProfile(update); err != nil {
		t.Fatalf("UpdateProfile failed: %v", err)
	}

	// Verify nested data survived
	got, err := repo.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}
	if got.Name != "Jane Doe Updated" {
		t.Errorf("expected name 'Jane Doe Updated', got %q", got.Name)
	}
	if len(got.Experience) != 1 {
		t.Errorf("expected 1 experience after UpdateProfile, got %d", len(got.Experience))
	}
	if len(got.Education) != 1 {
		t.Errorf("expected 1 education after UpdateProfile, got %d", len(got.Education))
	}
	if len(got.Projects) != 1 {
		t.Errorf("expected 1 project after UpdateProfile, got %d", len(got.Projects))
	}
}

func TestTemplateCRUD(t *testing.T) {
	repo := newTestRepo(t)

	template := &models.Template{
		Name:     "Standard CV",
		Format:   "docx",
		FilePath: "data/templates/standard.docx",
		TagCount: 9,
	}
	if err := repo.CreateTemplate(template); err != nil {
		t.Fatalf("CreateTemplate failed: %v", err)
	}
	if template.ID == 0 {
		t.Fatal("expected template ID to be set after CreateTemplate")
	}

	templates, err := repo.ListTemplates()
	if err != nil {
		t.Fatalf("ListTemplates failed: %v", err)
	}
	if len(templates) != 1 {
		t.Fatalf("expected 1 template, got %d", len(templates))
	}
	if templates[0].Name != "Standard CV" || templates[0].Format != "docx" ||
		templates[0].FilePath != "data/templates/standard.docx" || templates[0].TagCount != 9 {
		t.Fatalf("unexpected template: %+v", templates[0])
	}

	if err := repo.DeleteTemplate(template.ID); err != nil {
		t.Fatalf("DeleteTemplate failed: %v", err)
	}
	templates, err = repo.ListTemplates()
	if err != nil {
		t.Fatalf("ListTemplates failed: %v", err)
	}
	if len(templates) != 0 {
		t.Fatalf("expected 0 templates after delete, got %d", len(templates))
	}
}

func TestProfilePicture(t *testing.T) {
	repo := newTestRepo(t)
	profile := createTestProfile(t, repo)

	path, err := repo.GetProfilePicture(profile.ID)
	if err != nil {
		t.Fatalf("GetProfilePicture failed: %v", err)
	}
	if path != "" {
		t.Fatalf("expected empty picture path, got %q", path)
	}

	if err := repo.SetProfilePicture(profile.ID, "data/pictures/me.png"); err != nil {
		t.Fatalf("SetProfilePicture failed: %v", err)
	}

	path, err = repo.GetProfilePicture(profile.ID)
	if err != nil {
		t.Fatalf("GetProfilePicture failed: %v", err)
	}
	if path != "data/pictures/me.png" {
		t.Fatalf("expected picture path, got %q", path)
	}
}

func TestResumeFilePath(t *testing.T) {
	repo := newTestRepo(t)
	profile := createTestProfile(t, repo)

	resume := &models.Resume{
		ProfileID: profile.ID,
		Content:   "resume content",
		Format:    "docx",
		Filename:  "resume.docx",
		FilePath:  "output/resume.docx",
	}
	if err := repo.SaveResume(resume); err != nil {
		t.Fatalf("SaveResume failed: %v", err)
	}

	resumes, err := repo.ListResumes(profile.ID)
	if err != nil {
		t.Fatalf("ListResumes failed: %v", err)
	}
	if len(resumes) != 1 {
		t.Fatalf("expected 1 resume, got %d", len(resumes))
	}
	if resumes[0].FilePath != "output/resume.docx" || resumes[0].Filename != "resume.docx" {
		t.Fatalf("unexpected resume: %+v", resumes[0])
	}

	got, err := repo.GetResume(resumes[0].ID)
	if err != nil {
		t.Fatalf("GetResume failed: %v", err)
	}
	if got.FilePath != "output/resume.docx" {
		t.Fatalf("expected file path from GetResume, got %q", got.FilePath)
	}
}
