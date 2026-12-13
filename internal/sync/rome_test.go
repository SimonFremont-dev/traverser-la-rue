//nolint:exhaustruct,exhaustruct_v5 // test fixtures and HTTP clients use partial structs
package sync

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestROMEProvider_Name(t *testing.T) {
	p := NewROMEProvider(ROMEConfig{BaseURL: "http://localhost", Token: "test"})
	if p.Name() != "ROME" {
		t.Errorf("Name() = %q, want %q", p.Name(), "ROME")
	}
}

func TestROMEProvider_Version(t *testing.T) {
	p := NewROMEProvider(ROMEConfig{BaseURL: "http://localhost", Token: "test", Version: "4.0"})
	if p.Version() != "4.0" {
		t.Errorf("Version() = %q, want %q", p.Version(), "4.0")
	}
}

func TestROMEProvider_Fetch_ParsesCompetences(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Verify auth header
		auth := r.Header.Get("Authorization")
		if auth != "Bearer test-token" {
			t.Errorf("Authorization = %q, want %q", auth, "Bearer test-token")
		}

		resp := []struct {
			Code       string `json:"code"`
			Libelle    string `json:"libelle"`
			Type       string `json:"type"` // "savoir-faire" or "savoir-être"
			Definition string `json:"definition"`
		}{
			{Code: "SF001", Libelle: "Programmer en Python", Type: "savoir-faire", Definition: "Développer en Python"},
			{Code: "SE001", Libelle: "Communiquer efficacement", Type: "savoir-être", Definition: "Transmettre clairement"},
			{Code: "SE002", Libelle: "Travailler en équipe", Type: "savoir-être"},
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(resp)
	}))
	defer srv.Close()

	p := NewROMEProvider(ROMEConfig{
		BaseURL:    srv.URL,
		Token:      "test-token",
		Version:    "4.0",
		HTTPClient: &http.Client{Timeout: 5 * time.Second},
	})

	entries, err := p.Fetch(context.Background())
	if err != nil {
		t.Fatalf("Fetch() error = %v", err)
	}
	if len(entries) != 3 {
		t.Fatalf("Fetch() returned %d entries, want 3", len(entries))
	}

	// savoir-faire → Other
	if entries[0].Name != "Programmer en Python" || entries[0].TypeName != "Other" {
		t.Errorf("entries[0] = %+v, want savoir-faire mapped to Other", entries[0])
	}

	// savoir-être → Soft Skill
	if entries[1].TypeName != "Soft Skill" {
		t.Errorf("entries[1].TypeName = %q, want %q", entries[1].TypeName, "Soft Skill")
	}
	if entries[2].TypeName != "Soft Skill" {
		t.Errorf("entries[2].TypeName = %q, want %q", entries[2].TypeName, "Soft Skill")
	}
}

func TestROMEProvider_Fetch_HTTPError(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusUnauthorized)
	}))
	defer srv.Close()

	p := NewROMEProvider(ROMEConfig{
		BaseURL:    srv.URL,
		Token:      "bad-token",
		HTTPClient: &http.Client{Timeout: 5 * time.Second},
	})

	_, err := p.Fetch(context.Background())
	if err == nil {
		t.Fatal("Fetch() should return error on 401")
	}
	if !strings.Contains(err.Error(), "401") {
		t.Errorf("error should mention 401, got: %v", err)
	}
}

func TestROMEProvider_Fetch_MissingToken(t *testing.T) {
	p := NewROMEProvider(ROMEConfig{BaseURL: "http://localhost", Token: ""})
	_, err := p.Fetch(context.Background())
	if err == nil {
		t.Fatal("Fetch() should return error when token is empty")
	}
	if !strings.Contains(err.Error(), "token") {
		t.Errorf("error should mention missing token, got: %v", err)
	}
}
