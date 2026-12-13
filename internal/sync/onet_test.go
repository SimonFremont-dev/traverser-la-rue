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

func TestONETProvider_Name(t *testing.T) {
	p := NewONETProvider(ONETConfig{BaseURL: "http://localhost", Email: "a@b.c", Key: "k"})
	if p.Name() != "O*NET" {
		t.Errorf("Name() = %q, want %q", p.Name(), "O*NET")
	}
}

func TestONETProvider_Version(t *testing.T) {
	p := NewONETProvider(ONETConfig{BaseURL: "http://localhost", Email: "a@b.c", Key: "k", Version: "29.0"})
	if p.Version() != "29.0" {
		t.Errorf("Version() = %q, want %q", p.Version(), "29.0")
	}
}

func TestONETProvider_Fetch_ParsesSkills(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Verify auth query params
		if r.URL.Query().Get("email") != "test@example.com" {
			t.Errorf("email param = %q", r.URL.Query().Get("email"))
		}
		if r.URL.Query().Get("key") != "test-key" {
			t.Errorf("key param = %q", r.URL.Query().Get("key"))
		}

		resp := map[string]any{
			"element": []map[string]any{
				{"id": "4.A.1.a.1", "name": "Programming", "description": "Writing code"},
				{"id": "4.A.4.a.1", "name": "Active Listening", "description": "Giving full attention"},
			},
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(resp)
	}))
	defer srv.Close()

	p := NewONETProvider(ONETConfig{
		BaseURL:    srv.URL,
		Email:      "test@example.com",
		Key:        "test-key",
		Version:    "29.0-test",
		HTTPClient: &http.Client{Timeout: 5 * time.Second},
	})

	entries, err := p.Fetch(context.Background())
	if err != nil {
		t.Fatalf("Fetch() error = %v", err)
	}
	if len(entries) != 2 {
		t.Fatalf("Fetch() returned %d entries, want 2", len(entries))
	}
	if entries[0].Name != "Programming" {
		t.Errorf("entries[0].Name = %q, want %q", entries[0].Name, "Programming")
	}
	if entries[0].TypeName != "Other" {
		t.Errorf("entries[0].TypeName = %q, want %q", entries[0].TypeName, "Other")
	}
}

func TestONETProvider_Fetch_MissingCredentials(t *testing.T) {
	p := NewONETProvider(ONETConfig{BaseURL: "http://localhost", Email: "", Key: ""})
	_, err := p.Fetch(context.Background())
	if err == nil {
		t.Fatal("Fetch() should return error when credentials are missing")
	}
	if !strings.Contains(err.Error(), "credentials") && !strings.Contains(err.Error(), "email") {
		t.Errorf("error should mention credentials/email, got: %v", err)
	}
}

func TestONETProvider_Fetch_HTTPError(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusForbidden)
	}))
	defer srv.Close()

	p := NewONETProvider(ONETConfig{
		BaseURL:    srv.URL,
		Email:      "a@b.c",
		Key:        "bad",
		HTTPClient: &http.Client{Timeout: 5 * time.Second},
	})

	_, err := p.Fetch(context.Background())
	if err == nil {
		t.Fatal("Fetch() should return error on 403")
	}
}
