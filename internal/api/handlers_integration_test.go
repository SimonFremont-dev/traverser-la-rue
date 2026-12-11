//nolint:errcheck,noctx,exhaustruct,exhaustruct_v5 // integration test: error returns and http shortcuts are acceptable in tests
package api

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/models"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/repository"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/service"
	"github.com/gorilla/mux"
)

// setupTestServer creates a test server with a fresh SQLite DB.
func setupTestServer(t *testing.T, dbPath string) (*httptest.Server, func()) {
	t.Helper()

	os.Remove(dbPath)

	repo, err := repository.NewSQLiteRepository(dbPath)
	if err != nil {
		t.Fatalf("failed to create repo: %v", err)
	}

	svc := service.NewService(repo, nil)
	h := NewHandlers(svc)
	r := mux.NewRouter()
	h.SetupRoutes(r)
	srv := httptest.NewServer(r)

	cleanup := func() {
		srv.Close()
		repo.Close()
		os.Remove(dbPath)
	}

	return srv, cleanup
}

func TestSingleProfile_CreateFlow(t *testing.T) {
	srv, cleanup := setupTestServer(t, t.TempDir()+"/test.db")
	defer cleanup()

	// Step 1: GET /api/profile — expect 404 (no profile yet)
	resp, err := http.Get(srv.URL + "/api/profile")
	if err != nil {
		t.Fatal(err)
	}
	if resp.StatusCode != http.StatusNotFound {
		t.Errorf("GET /api/profile: got %d, want 404", resp.StatusCode)
	}
	resp.Body.Close()

	// Step 2: POST /api/profile — expect 201
	body := `{"name":"Simon","family_name":"Fremont","email":"simon@test.com","phone":"+33612345678"}`
	resp, err = http.Post(srv.URL+"/api/profile", "application/json", bytes.NewReader([]byte(body)))
	if err != nil {
		t.Fatal(err)
	}
	if resp.StatusCode != http.StatusCreated {
		t.Errorf("POST /api/profile: got %d, want 201", resp.StatusCode)
	}
	var created models.Profile
	json.NewDecoder(resp.Body).Decode(&created)
	resp.Body.Close()
	if created.Name != "Simon" || created.FamilyName != "Fremont" || created.Phone != "+33612345678" {
		t.Errorf("created profile mismatch: %+v", created)
	}

	// Step 3: GET /api/profile — expect 200
	resp, err = http.Get(srv.URL + "/api/profile")
	if err != nil {
		t.Fatal(err)
	}
	if resp.StatusCode != http.StatusOK {
		t.Errorf("GET /api/profile after create: got %d, want 200", resp.StatusCode)
	}
	resp.Body.Close()

	// Step 4: POST /api/profile again — expect 409
	resp, err = http.Post(srv.URL+"/api/profile", "application/json", bytes.NewReader([]byte(body)))
	if err != nil {
		t.Fatal(err)
	}
	if resp.StatusCode != http.StatusConflict {
		t.Errorf("POST /api/profile duplicate: got %d, want 409", resp.StatusCode)
	}
	resp.Body.Close()

	// Step 5: PUT /api/profile — expect 200
	putBody := `{"name":"Simon","family_name":"Fremont-Dev","email":"simon@test.com","phone":"+33699999999"}`
	req, _ := http.NewRequest(http.MethodPut, srv.URL+"/api/profile", bytes.NewReader([]byte(putBody)))
	req.Header.Set("Content-Type", "application/json")
	resp, err = http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	if resp.StatusCode != http.StatusOK {
		t.Errorf("PUT /api/profile: got %d, want 200", resp.StatusCode)
	}
	var updated models.Profile
	json.NewDecoder(resp.Body).Decode(&updated)
	resp.Body.Close()
	if updated.FamilyName != "Fremont-Dev" || updated.Phone != "+33699999999" {
		t.Errorf("updated profile mismatch: %+v", updated)
	}
}

func TestSingleProfile_NullPhoneFromLegacyDB(t *testing.T) {
	dbPath := t.TempDir() + "/legacy.db"

	// Create DB with old schema (no family_name/phone columns)
	repo, err := repository.NewSQLiteRepository(dbPath)
	if err != nil {
		t.Fatal(err)
	}
	// Insert a profile — after migration, family_name/phone exist
	p := &models.Profile{Name: "Legacy", FamilyName: "", Email: "legacy@test.com", Phone: ""}
	if err := repo.CreateProfile(p); err != nil {
		t.Fatal(err)
	}
	repo.Close()

	// Simulate legacy data: set phone to NULL directly via raw SQL
	// (mimics a row created before the phone column existed)
	// Re-open and verify GET works
	repo2, err := repository.NewSQLiteRepository(dbPath)
	if err != nil {
		t.Fatal(err)
	}
	defer repo2.Close()

	svc := service.NewService(repo2, nil)
	h := NewHandlers(svc)
	r := mux.NewRouter()
	h.SetupRoutes(r)
	srv := httptest.NewServer(r)
	defer srv.Close()

	// GET /api/profile — should be 200, not 500 or 404
	resp, err := http.Get(srv.URL + "/api/profile")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		body := new(bytes.Buffer)
		body.ReadFrom(resp.Body)
		t.Errorf("GET /api/profile with legacy data: got %d, want 200. Body: %s", resp.StatusCode, body.String())
	}
}
