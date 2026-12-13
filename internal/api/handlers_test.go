//nolint:exhaustruct,exhaustruct_v5 // test fixtures use partial struct literals
package api

import (
	"archive/zip"
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/models"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/repository"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/service"
	"github.com/gorilla/mux"
)

// newTestRouter builds the full API router backed by a temporary SQLite DB.
func newTestRouter(t *testing.T) (*mux.Router, *service.Service) {
	t.Helper()

	dbPath := filepath.Join(t.TempDir(), "test.db")
	repo, err := repository.NewSQLiteRepository(dbPath)
	if err != nil {
		t.Fatalf("failed to create test repository: %v", err)
	}
	t.Cleanup(func() { _ = repo.Close() })

	svc := service.NewService(repo, nil)
	handlers := NewHandlers(svc)

	r := mux.NewRouter()
	handlers.SetupRoutes(r)
	return r, svc
}

// doRequest performs an HTTP request against the test router.
func doRequest(t *testing.T, r *mux.Router, method, path string, body any) *httptest.ResponseRecorder {
	t.Helper()

	var reader *bytes.Reader
	if body != nil {
		raw, err := json.Marshal(body)
		if err != nil {
			t.Fatalf("failed to marshal body: %v", err)
		}
		reader = bytes.NewReader(raw)
	} else {
		reader = bytes.NewReader(nil)
	}

	req := httptest.NewRequestWithContext(context.Background(), method, path, reader)
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, req)
	return rec
}

// seedProfile inserts a profile with one experience, education, project and custom skill.
func seedProfile(t *testing.T, svc *service.Service) *models.Profile {
	t.Helper()

	profile := &models.Profile{
		Name:  "Jane Doe",
		Email: "jane@example.com",
		Experience: []models.ProfileExperience{
			{Company: "Acme", Position: "Dev", StartDate: "2020-01"},
		},
		Education: []models.ProfileEducation{
			{Institution: "MIT", Degree: "MSc"},
		},
		Projects: []models.Project{
			{Name: "CV Builder"},
		},
		CustomSkills: []models.CustomSkill{
			{Name: "Go", Proficiency: "Expert"},
		},
	}
	if err := svc.CreateProfile(profile); err != nil {
		t.Fatalf("failed to seed profile: %v", err)
	}
	return profile
}

func TestGetProfileReturnsNestedData(t *testing.T) {
	r, svc := newTestRouter(t)
	profile := seedProfile(t, svc)

	// Link a skill to the experience
	full, err := svc.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}
	expID := full.Experience[0].ID
	if err := svc.LinkEntitySkill("experience", expID, models.SkillRef{ID: 5, Name: "Go", Source: "db"}); err != nil {
		t.Fatalf("LinkEntitySkill failed: %v", err)
	}

	rec := doRequest(t, r, "GET", fmt.Sprintf("/api/profiles/%d", profile.ID), nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
	}

	var got models.Profile
	if err := json.NewDecoder(rec.Body).Decode(&got); err != nil {
		t.Fatalf("failed to decode response: %v", err)
	}
	if got.Name != "Jane Doe" {
		t.Errorf("unexpected name: %q", got.Name)
	}
	if len(got.Experience) != 1 || len(got.Education) != 1 || len(got.Projects) != 1 {
		t.Fatalf("expected nested experience/education/projects, got %+v", got)
	}
	if len(got.Experience[0].Skills) != 1 || got.Experience[0].Skills[0].Name != "Go" {
		t.Errorf("expected linked skill on experience, got %+v", got.Experience[0].Skills)
	}
	if len(got.CustomSkills) != 1 || got.CustomSkills[0].Name != "Go" {
		t.Errorf("expected custom skill, got %+v", got.CustomSkills)
	}
}

func TestExperienceEndpoints(t *testing.T) {
	r, svc := newTestRouter(t)
	profile := seedProfile(t, svc)

	// POST
	rec := doRequest(t, r, "POST", fmt.Sprintf("/api/profiles/%d/experiences", profile.ID),
		models.ProfileExperience{Company: "Globex", Position: "Senior Dev", StartDate: "2024-01", Current: true})
	if rec.Code != http.StatusOK && rec.Code != http.StatusCreated {
		t.Fatalf("POST experience: expected 200/201, got %d: %s", rec.Code, rec.Body.String())
	}
	var created models.ProfileExperience
	if err := json.NewDecoder(rec.Body).Decode(&created); err != nil {
		t.Fatalf("failed to decode POST response: %v", err)
	}
	if created.ID == 0 {
		t.Fatal("expected created experience to have an ID")
	}

	// PUT
	created.Position = "Staff Engineer"
	rec = doRequest(t, r, "PUT", fmt.Sprintf("/api/profiles/%d/experiences/%d", profile.ID, created.ID), created)
	if rec.Code != http.StatusOK {
		t.Fatalf("PUT experience: expected 200, got %d: %s", rec.Code, rec.Body.String())
	}

	full, _ := svc.GetProfile(profile.ID)
	var found bool
	for _, e := range full.Experience {
		if e.ID == created.ID {
			found = true
			if e.Position != "Staff Engineer" {
				t.Errorf("position not updated: %q", e.Position)
			}
		}
	}
	if !found {
		t.Error("updated experience not found")
	}

	// DELETE
	rec = doRequest(t, r, "DELETE", fmt.Sprintf("/api/profiles/%d/experiences/%d", profile.ID, created.ID), nil)
	if rec.Code != http.StatusOK && rec.Code != http.StatusNoContent {
		t.Fatalf("DELETE experience: expected 200/204, got %d: %s", rec.Code, rec.Body.String())
	}
	full, _ = svc.GetProfile(profile.ID)
	for _, e := range full.Experience {
		if e.ID == created.ID {
			t.Error("experience should be deleted")
		}
	}
}

func TestEducationAndProjectEndpoints(t *testing.T) {
	r, svc := newTestRouter(t)
	profile := seedProfile(t, svc)

	// Education POST/PUT/DELETE
	rec := doRequest(t, r, "POST", fmt.Sprintf("/api/profiles/%d/education", profile.ID),
		models.ProfileEducation{Institution: "Stanford", Degree: "BSc"})
	if rec.Code != http.StatusOK && rec.Code != http.StatusCreated {
		t.Fatalf("POST education: got %d: %s", rec.Code, rec.Body.String())
	}
	var edu models.ProfileEducation
	if err := json.NewDecoder(rec.Body).Decode(&edu); err != nil {
		t.Fatalf("decode education: %v", err)
	}
	edu.Degree = "PhD"
	rec = doRequest(t, r, "PUT", fmt.Sprintf("/api/profiles/%d/education/%d", profile.ID, edu.ID), edu)
	if rec.Code != http.StatusOK {
		t.Fatalf("PUT education: got %d: %s", rec.Code, rec.Body.String())
	}
	rec = doRequest(t, r, "DELETE", fmt.Sprintf("/api/profiles/%d/education/%d", profile.ID, edu.ID), nil)
	if rec.Code != http.StatusOK && rec.Code != http.StatusNoContent {
		t.Fatalf("DELETE education: got %d: %s", rec.Code, rec.Body.String())
	}

	// Project POST/PUT/DELETE
	rec = doRequest(t, r, "POST", fmt.Sprintf("/api/profiles/%d/projects", profile.ID),
		models.Project{Name: "OSS Tool", Description: "CLI", StartDate: "2024-01"})
	if rec.Code != http.StatusOK && rec.Code != http.StatusCreated {
		t.Fatalf("POST project: got %d: %s", rec.Code, rec.Body.String())
	}
	var proj models.Project
	if err := json.NewDecoder(rec.Body).Decode(&proj); err != nil {
		t.Fatalf("decode project: %v", err)
	}
	proj.Description = "Open source CLI"
	rec = doRequest(t, r, "PUT", fmt.Sprintf("/api/profiles/%d/projects/%d", profile.ID, proj.ID), proj)
	if rec.Code != http.StatusOK {
		t.Fatalf("PUT project: got %d: %s", rec.Code, rec.Body.String())
	}
	rec = doRequest(t, r, "DELETE", fmt.Sprintf("/api/profiles/%d/projects/%d", profile.ID, proj.ID), nil)
	if rec.Code != http.StatusOK && rec.Code != http.StatusNoContent {
		t.Fatalf("DELETE project: got %d: %s", rec.Code, rec.Body.String())
	}

	full, err := svc.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}
	if len(full.Education) != 1 { // only the seeded one remains
		t.Errorf("expected 1 education, got %+v", full.Education)
	}
	if len(full.Projects) != 1 { // only the seeded one remains
		t.Errorf("expected 1 project, got %+v", full.Projects)
	}
}

func TestEntitySkillLinkEndpoints(t *testing.T) {
	r, svc := newTestRouter(t)
	profile := seedProfile(t, svc)
	full, _ := svc.GetProfile(profile.ID)
	expID := full.Experience[0].ID
	eduID := full.Education[0].ID
	projID := full.Projects[0].ID

	cases := []struct {
		name  string
		base  string
		other string
	}{
		{"experience", fmt.Sprintf("/api/profiles/%d/experiences/%d/skills", profile.ID, expID), "experience"},
		{"education", fmt.Sprintf("/api/profiles/%d/education/%d/skills", profile.ID, eduID), "education"},
		{"project", fmt.Sprintf("/api/profiles/%d/projects/%d/skills", profile.ID, projID), "project"},
	}

	for _, tc := range cases {
		// POST link with body
		rec := doRequest(t, r, "POST", tc.base, models.SkillRef{ID: 11, Name: "Docker", Source: "db"})
		if rec.Code != http.StatusOK && rec.Code != http.StatusCreated {
			t.Fatalf("%s: POST link got %d: %s", tc.name, rec.Code, rec.Body.String())
		}

		// DELETE link with path skillId
		rec = doRequest(t, r, "DELETE", fmt.Sprintf("%s/%d?source=db", tc.base, 11), nil)
		if rec.Code != http.StatusOK && rec.Code != http.StatusNoContent {
			t.Fatalf("%s: DELETE link got %d: %s", tc.name, rec.Code, rec.Body.String())
		}
	}

	// Verify via profile that links were removed
	full, err := svc.GetProfile(profile.ID)
	if err != nil {
		t.Fatalf("GetProfile failed: %v", err)
	}
	if len(full.Experience[0].Skills) != 0 || len(full.Education[0].Skills) != 0 || len(full.Projects[0].Skills) != 0 {
		t.Errorf("expected all links removed, got exp=%+v edu=%+v proj=%+v",
			full.Experience[0].Skills, full.Education[0].Skills, full.Projects[0].Skills)
	}
}

func TestCustomSkillEndpoints(t *testing.T) {
	r, svc := newTestRouter(t)
	profile := seedProfile(t, svc)

	// GET
	rec := doRequest(t, r, "GET", fmt.Sprintf("/api/profiles/%d/custom-skills", profile.ID), nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("GET custom-skills: got %d: %s", rec.Code, rec.Body.String())
	}
	var skills []models.CustomSkill
	if err := json.NewDecoder(rec.Body).Decode(&skills); err != nil {
		t.Fatalf("decode custom skills: %v", err)
	}
	if len(skills) != 1 {
		t.Fatalf("expected 1 custom skill, got %+v", skills)
	}

	// POST
	rec = doRequest(t, r, "POST", fmt.Sprintf("/api/profiles/%d/custom-skills", profile.ID),
		models.CustomSkill{Name: "Kubernetes", Category: "devops"})
	if rec.Code != http.StatusOK && rec.Code != http.StatusCreated {
		t.Fatalf("POST custom-skill: got %d: %s", rec.Code, rec.Body.String())
	}

	rec = doRequest(t, r, "GET", fmt.Sprintf("/api/profiles/%d/custom-skills", profile.ID), nil)
	if err := json.NewDecoder(rec.Body).Decode(&skills); err != nil {
		t.Fatalf("decode custom skills: %v", err)
	}
	if len(skills) != 2 {
		t.Fatalf("expected 2 custom skills, got %+v", skills)
	}

	// DELETE
	var toDelete int
	for _, s := range skills {
		if s.Name == "Kubernetes" {
			toDelete = s.ID
		}
	}
	rec = doRequest(t, r, "DELETE", fmt.Sprintf("/api/profiles/%d/custom-skills/%d", profile.ID, toDelete), nil)
	if rec.Code != http.StatusOK && rec.Code != http.StatusNoContent {
		t.Fatalf("DELETE custom-skill: got %d: %s", rec.Code, rec.Body.String())
	}
}

func TestMatchReturnsDTO(t *testing.T) {
	r, svc := newTestRouter(t)
	profile := seedProfile(t, svc)

	// Link Go to an experience so it is entity-backed and matchable
	full, _ := svc.GetProfile(profile.ID)
	expID := full.Experience[0].ID
	goSkill := full.CustomSkills[0]
	if err := svc.LinkEntitySkill("experience", expID, models.SkillRef{ID: goSkill.ID, Name: goSkill.Name, Source: "custom"}); err != nil {
		t.Fatalf("LinkEntitySkill failed: %v", err)
	}

	rec := doRequest(t, r, "POST", "/api/match", models.MatchRequest{
		ProfileID: profile.ID,
		Keywords:  []string{"go", "rust"},
	})
	if rec.Code != http.StatusOK {
		t.Fatalf("POST /api/match: got %d: %s", rec.Code, rec.Body.String())
	}

	var resp models.MatchResultDTO
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatalf("decode match response: %v", err)
	}
	if len(resp.Matched) != 1 || resp.Matched[0] != "Go" {
		t.Errorf("unexpected matched: %+v", resp.Matched)
	}
	if len(resp.Unmatched) != 1 || resp.Unmatched[0] != "rust" {
		t.Errorf("unexpected unmatched: %+v", resp.Unmatched)
	}
}

func TestExportEndpoint(t *testing.T) {
	r, svc := newTestRouter(t)
	profile := seedProfile(t, svc)
	full, _ := svc.GetProfile(profile.ID)

	rec := doRequest(t, r, "POST", "/api/export", models.ExportRequest{
		ProfileID:             profile.ID,
		SelectedExperienceIDs: []int{full.Experience[0].ID},
		SelectedEducationIDs:  []int{full.Education[0].ID},
		SelectedProjectIDs:    []int{full.Projects[0].ID},
		Keywords:              []string{"Go"},
	})
	if rec.Code != http.StatusOK {
		t.Fatalf("POST /api/export: got %d: %s", rec.Code, rec.Body.String())
	}

	var resp models.ExportResponse
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatalf("decode export response: %v", err)
	}
	content := resp.Content
	idxExp := strings.Index(content, "EXPERIENCE")
	idxEdu := strings.Index(content, "EDUCATION")
	idxProj := strings.Index(content, "PROJECTS")
	if idxExp == -1 || idxEdu == -1 || idxProj == -1 || (idxExp >= idxEdu || idxEdu >= idxProj) {
		t.Errorf("sections missing or out of order:\n%s", content)
	}
	if !strings.Contains(content, "Acme") || !strings.Contains(content, "MIT") || !strings.Contains(content, "CV Builder") {
		t.Errorf("expected all selected sections in content:\n%s", content)
	}
}

func TestSkillsSearchEndpoint(t *testing.T) {
	r, _ := newTestRouter(t)

	rec := doRequest(t, r, "GET", "/api/skills/search?q=go", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("GET /api/skills/search: got %d: %s", rec.Code, rec.Body.String())
	}
	var resp struct {
		Skills []models.SkillWithDetails `json:"skills"`
		Count  int                       `json:"count"`
	}
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatalf("decode search response: %v", err)
	}
	// No PostgreSQL in tests: empty result but valid shape
	if resp.Skills == nil {
		t.Error("expected skills to be a non-nil array")
	}
}

func TestExtractKeywordsWithProfileID(t *testing.T) {
	r, svc := newTestRouter(t)
	profile := seedProfile(t, svc)

	// seedProfile adds custom skill "Go". Without profile_id, extraction
	// against an empty DB dictionary yields nothing.
	rec := doRequest(t, r, "POST", "/api/extract-keywords", map[string]any{
		"text": "I use Go every day",
	})
	if rec.Code != http.StatusOK {
		t.Fatalf("POST /api/extract-keywords: got %d: %s", rec.Code, rec.Body.String())
	}
	var resp models.KeywordExtractionResponse
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if len(resp.Keywords) != 0 {
		t.Errorf("expected no keywords without profile_id, got %v", resp.Keywords)
	}

	// With profile_id, the custom skill "Go" should be detected.
	rec = doRequest(t, r, "POST", "/api/extract-keywords", map[string]any{
		"text":       "I use Go every day",
		"profile_id": profile.ID,
	})
	if rec.Code != http.StatusOK {
		t.Fatalf("POST /api/extract-keywords with profile_id: got %d: %s", rec.Code, rec.Body.String())
	}
	resp = models.KeywordExtractionResponse{}
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatalf("decode: %v", err)
	}
	found := false
	for _, kw := range resp.Keywords {
		if kw == "Go" {
			found = true
		}
	}
	if !found {
		t.Errorf("expected Go in extracted keywords with profile_id, got %v", resp.Keywords)
	}
}

func TestCreateCustomSkillThenExtractAndMatch(t *testing.T) {
	r, svc := newTestRouter(t)
	profile := seedProfile(t, svc)

	// Link Go to an experience so it is entity-backed and matchable
	full, _ := svc.GetProfile(profile.ID)
	expID := full.Experience[0].ID
	goSkill := full.CustomSkills[0]
	if err := svc.LinkEntitySkill("experience", expID, models.SkillRef{ID: goSkill.ID, Name: goSkill.Name, Source: "custom"}); err != nil {
		t.Fatalf("LinkEntitySkill failed: %v", err)
	}

	// Step 1: create a new detection-only custom skill "Terraform" via the API
	// (as if added from offer text selection — detected but not matched)
	rec := doRequest(t, r, "POST", fmt.Sprintf("/api/profiles/%d/custom-skills", profile.ID), map[string]any{
		"name":           "Terraform",
		"detection_only": true,
	})
	if rec.Code != http.StatusCreated {
		t.Fatalf("POST custom-skills: got %d: %s", rec.Code, rec.Body.String())
	}
	var created models.CustomSkill
	if err := json.NewDecoder(rec.Body).Decode(&created); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if created.Name != "Terraform" {
		t.Errorf("expected Terraform, got %q", created.Name)
	}

	// Step 2: re-extract keywords with profile_id — Terraform should now be detected
	rec = doRequest(t, r, "POST", "/api/extract-keywords", map[string]any{
		"text":       "We use Terraform and Go for infra",
		"profile_id": profile.ID,
	})
	if rec.Code != http.StatusOK {
		t.Fatalf("POST extract-keywords: got %d: %s", rec.Code, rec.Body.String())
	}
	var extractResp models.KeywordExtractionResponse
	if err := json.NewDecoder(rec.Body).Decode(&extractResp); err != nil {
		t.Fatalf("decode: %v", err)
	}
	kwSet := map[string]bool{}
	for _, kw := range extractResp.Keywords {
		kwSet[kw] = true
	}
	if !kwSet["Terraform"] {
		t.Errorf("expected Terraform in extracted keywords, got %v", extractResp.Keywords)
	}
	if !kwSet["Go"] {
		t.Errorf("expected Go in extracted keywords, got %v", extractResp.Keywords)
	}

	// Step 3: match the extracted keywords against the profile — both should match
	rec = doRequest(t, r, "POST", "/api/match", map[string]any{
		"profile_id": profile.ID,
		"keywords":   extractResp.Keywords,
	})
	if rec.Code != http.StatusOK {
		t.Fatalf("POST /api/match: got %d: %s", rec.Code, rec.Body.String())
	}
	var matchResp models.MatchResultDTO
	if err := json.NewDecoder(rec.Body).Decode(&matchResp); err != nil {
		t.Fatalf("decode: %v", err)
	}
	matchedSet := map[string]bool{}
	for _, m := range matchResp.Matched {
		matchedSet[m] = true
	}
	// Go is a real profile skill (seedProfile) → should match
	if !matchedSet["Go"] {
		t.Errorf("expected Go matched, got %v", matchResp.Matched)
	}
	// Terraform is detection-only → should NOT match even though it was extracted
	if matchedSet["Terraform"] {
		t.Errorf("Terraform is detection-only and should NOT be matched, got %v", matchResp.Matched)
	}
	unmatchedSet := map[string]bool{}
	for _, u := range matchResp.Unmatched {
		unmatchedSet[u] = true
	}
	if !unmatchedSet["Terraform"] {
		t.Errorf("expected Terraform in unmatched, got %v", matchResp.Unmatched)
	}
}

// --- Resume generation: templates, picture, generate, resumes ---.

// newTestRouterWithStorage builds the router with temp storage dirs for files.
func newTestRouterWithStorage(t *testing.T) (*mux.Router, *service.Service) {
	t.Helper()

	dir := t.TempDir()
	dbPath := filepath.Join(dir, "test.db")
	repo, err := repository.NewSQLiteRepository(dbPath)
	if err != nil {
		t.Fatalf("failed to create test repository: %v", err)
	}
	t.Cleanup(func() { _ = repo.Close() })

	svc := service.NewServiceWithStorage(repo, nil, filepath.Join(dir, "data"), filepath.Join(dir, "output"))
	handlers := NewHandlers(svc)

	r := mux.NewRouter()
	handlers.SetupRoutes(r)
	return r, svc
}

// minimalDocx builds a tiny valid .docx containing the given text in document.xml.
func minimalDocx(t *testing.T, text string) []byte {
	t.Helper()

	buf := new(bytes.Buffer)
	zw := zip.NewWriter(buf)

	doc := `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body><w:p><w:r><w:t xml:space="preserve">` + text + `</w:t></w:r></w:p></w:body>
</w:document>`

	for name, content := range map[string]string{
		"[Content_Types].xml":          `<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
		"_rels/.rels":                  `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
		"word/_rels/document.xml.rels": `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>`,
		"word/document.xml":            doc,
	} {
		w, err := zw.Create(name)
		if err != nil {
			t.Fatalf("zip create: %v", err)
		}
		if _, err := w.Write([]byte(content)); err != nil {
			t.Fatalf("zip write: %v", err)
		}
	}
	if err := zw.Close(); err != nil {
		t.Fatalf("zip close: %v", err)
	}

	return buf.Bytes()
}

func multipartBody(t *testing.T, field, filename string, content []byte, extra map[string]string) (*bytes.Buffer, string) {
	t.Helper()

	buf := new(bytes.Buffer)
	mw := multipart.NewWriter(buf)
	for k, v := range extra {
		if err := mw.WriteField(k, v); err != nil {
			t.Fatalf("write field: %v", err)
		}
	}
	part, err := mw.CreateFormFile(field, filename)
	if err != nil {
		t.Fatalf("create form file: %v", err)
	}
	if _, err := part.Write(content); err != nil {
		t.Fatalf("write content: %v", err)
	}
	if err := mw.Close(); err != nil {
		t.Fatalf("close writer: %v", err)
	}

	return buf, mw.FormDataContentType()
}

func doMultipart(t *testing.T, r *mux.Router, method, path string, buf *bytes.Buffer, contentType string) *httptest.ResponseRecorder {
	t.Helper()

	req := httptest.NewRequestWithContext(context.Background(), method, path, buf)
	req.Header.Set("Content-Type", contentType)
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, req)
	return rec
}

func createTestProfileSvc(t *testing.T, svc *service.Service) *models.Profile {
	t.Helper()

	profile := &models.Profile{Name: "Jane", FamilyName: "Doe", Email: "jane@example.com"}
	if err := svc.CreateProfile(profile); err != nil {
		t.Fatalf("CreateProfile: %v", err)
	}
	return profile
}

func uploadTestTemplate(t *testing.T, r *mux.Router) models.Template {
	t.Helper()

	body, ct := multipartBody(t, "file", "cv.docx", minimalDocx(t, "{{name}} {{skills}}"), map[string]string{"name": "CV"})
	rec := doMultipart(t, r, "POST", "/api/templates", body, ct)
	if rec.Code != http.StatusCreated {
		t.Fatalf("upload template: expected 201, got %d: %s", rec.Code, rec.Body.String())
	}

	var tpl models.Template
	if err := json.Unmarshal(rec.Body.Bytes(), &tpl); err != nil {
		t.Fatalf("decode template: %v", err)
	}
	return tpl
}

func TestTemplateUploadListDelete(t *testing.T) {
	r, _ := newTestRouterWithStorage(t)

	tpl := uploadTestTemplate(t, r)
	if tpl.ID == 0 || tpl.Name != "CV" || tpl.Format != "docx" {
		t.Fatalf("unexpected template: %+v", tpl)
	}
	if tpl.TagCount != 2 {
		t.Fatalf("expected tag_count 2, got %d", tpl.TagCount)
	}

	rec := doRequest(t, r, "GET", "/api/templates", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("list templates: expected 200, got %d", rec.Code)
	}
	var list struct {
		Templates []models.Template `json:"templates"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &list); err != nil {
		t.Fatalf("decode list: %v", err)
	}
	if len(list.Templates) != 1 {
		t.Fatalf("expected 1 template, got %d", len(list.Templates))
	}

	rec = doRequest(t, r, "DELETE", fmt.Sprintf("/api/templates/%d", tpl.ID), nil)
	if rec.Code != http.StatusNoContent {
		t.Fatalf("delete template: expected 204, got %d", rec.Code)
	}
}

func TestTemplateUploadRejectsNonDocx(t *testing.T) {
	r, _ := newTestRouterWithStorage(t)

	body, ct := multipartBody(t, "file", "notes.txt", []byte("hello"), map[string]string{"name": "bad"})
	rec := doMultipart(t, r, "POST", "/api/templates", body, ct)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for non-docx, got %d", rec.Code)
	}
}

func TestProfilePictureUploadAndGet(t *testing.T) {
	r, svc := newTestRouterWithStorage(t)
	profile := createTestProfileSvc(t, svc)

	png := []byte{0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3, 4}
	body, ct := multipartBody(t, "picture", "me.png", png, nil)
	rec := doMultipart(t, r, "POST", "/api/profile/picture", body, ct)
	if rec.Code != http.StatusCreated {
		t.Fatalf("upload picture: expected 201, got %d: %s", rec.Code, rec.Body.String())
	}
	_ = profile

	rec = doRequest(t, r, "GET", "/api/profile/picture", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("get picture: expected 200, got %d", rec.Code)
	}
	if rec.Header().Get("Content-Type") != "image/png" {
		t.Fatalf("expected image/png, got %q", rec.Header().Get("Content-Type"))
	}
	if !bytes.Equal(rec.Body.Bytes(), png) {
		t.Fatal("picture bytes mismatch")
	}
}

func TestGenerateResumeDocxAndDownload(t *testing.T) {
	r, svc := newTestRouterWithStorage(t)
	profile := createTestProfileSvc(t, svc)
	tpl := uploadTestTemplate(t, r)

	genReq := map[string]any{
		"profile_id":  profile.ID,
		"template_id": tpl.ID,
		"keywords":    []string{"Go"},
		"format":      "docx",
	}
	rec := doRequest(t, r, "POST", "/api/resume/generate", genReq)
	if rec.Code != http.StatusOK {
		t.Fatalf("generate: expected 200, got %d: %s", rec.Code, rec.Body.String())
	}
	if cd := rec.Header().Get("Content-Disposition"); !strings.Contains(cd, "attachment") {
		t.Fatalf("expected attachment download, got %q", cd)
	}
	if ct := rec.Header().Get("Content-Type"); ct != "application/vnd.openxmlformats-officedocument.wordprocessingml.document" {
		t.Fatalf("expected docx content type, got %q", ct)
	}

	// Body must be a valid docx with the name replaced.
	zr, err := zip.NewReader(bytes.NewReader(rec.Body.Bytes()), int64(rec.Body.Len()))
	if err != nil {
		t.Fatalf("response is not a zip: %v", err)
	}
	found := false
	for _, f := range zr.File {
		if f.Name == "word/document.xml" {
			rc, _ := f.Open()
			b, _ := io.ReadAll(rc)
			_ = rc.Close()
			if strings.Contains(string(b), "Jane") {
				found = true
			}
		}
	}
	if !found {
		t.Fatal("expected generated document to contain profile name")
	}

	// List + download the persisted resume.
	rec = doRequest(t, r, "GET", fmt.Sprintf("/api/resumes?profile_id=%d", profile.ID), nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("list resumes: expected 200, got %d", rec.Code)
	}
	var resumes []models.Resume
	if err := json.Unmarshal(rec.Body.Bytes(), &resumes); err != nil {
		t.Fatalf("decode resumes: %v", err)
	}
	if len(resumes) != 1 {
		t.Fatalf("expected 1 resume, got %d", len(resumes))
	}

	rec = doRequest(t, r, "GET", fmt.Sprintf("/api/resumes/%d/download", resumes[0].ID), nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("download resume: expected 200, got %d", rec.Code)
	}
	if rec.Body.Len() == 0 {
		t.Fatal("download body empty")
	}
}

func TestGenerateResumeHTML(t *testing.T) {
	r, svc := newTestRouterWithStorage(t)
	profile := createTestProfileSvc(t, svc)

	genReq := map[string]any{
		"profile_id": profile.ID,
		"format":     "html",
		"keywords":   []string{"Go"},
	}
	rec := doRequest(t, r, "POST", "/api/resume/generate", genReq)
	if rec.Code != http.StatusOK {
		t.Fatalf("generate html: expected 200, got %d: %s", rec.Code, rec.Body.String())
	}
	if ct := rec.Header().Get("Content-Type"); ct != "text/html; charset=utf-8" {
		t.Fatalf("expected html content type, got %q", ct)
	}
	if !strings.Contains(rec.Body.String(), "Jane") {
		t.Fatal("expected HTML to contain profile name")
	}
}
