//nolint:exhaustruct,exhaustruct_v5 // test fixtures and HTTP clients use partial structs
package sync

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

// escoConcept represents a single ESCO concept in the API response.
type escoConcept struct {
	URI         string `json:"uri"`
	PrefLabel   string `json:"prefLabel"`
	Definition  string `json:"definition"`
	ConceptType string `json:"conceptType"`
}

// escoResponse is the paginated API response wrapper.
type escoResponse struct {
	Embedded struct {
		Concepts []escoConcept `json:"concepts"`
	} `json:"_embedded"` //nolint:tagliatelle // ESCO API uses HAL _embedded
	Total int `json:"total"`
}

// newTestESCOProvider creates an ESCOProvider pointing at a test server.
func newTestESCOProvider(t *testing.T, server *httptest.Server, langs []string) *ESCOProvider {
	t.Helper()
	return NewESCOProvider(ESCOConfig{
		BaseURL:    server.URL,
		Langs:      langs,
		Version:    "v1.2.1-test",
		HTTPClient: &http.Client{Timeout: 5 * time.Second},
		PageDelay:  0, // no delay in tests
	})
}

func TestESCOProvider_Name(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(_ http.ResponseWriter, _ *http.Request) {}))
	defer srv.Close()

	p := newTestESCOProvider(t, srv, []string{"en"})
	if p.Name() != "ESCO" {
		t.Errorf("Name() = %q, want %q", p.Name(), "ESCO")
	}
}

func TestESCOProvider_Version(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(_ http.ResponseWriter, _ *http.Request) {}))
	defer srv.Close()

	p := newTestESCOProvider(t, srv, []string{"en"})
	if p.Version() != "v1.2.1-test" {
		t.Errorf("Version() = %q, want %q", p.Version(), "v1.2.1-test")
	}
}

func TestESCOProvider_Fetch_PaginatesAndParses(t *testing.T) {
	// Page 1: 2 concepts, total=3. Page 2: 1 concept.
	page := 0
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		offset := r.URL.Query().Get("offset")
		lang := r.URL.Query().Get("language")

		if lang != "en" {
			t.Errorf("language = %q, want %q", lang, "en")
		}

		var resp escoResponse
		switch offset {
		case "0":
			page = 1
			resp.Total = 3
			resp.Embedded.Concepts = []escoConcept{
				{URI: "http://data.europa.eu/esco/skill/1", PrefLabel: "Go", Definition: "Go programming language", ConceptType: "skill"},
				{URI: "http://data.europa.eu/esco/skill/2", PrefLabel: "Communication", Definition: "Ability to convey information", ConceptType: "transversalSkill"},
			}
		case "2":
			page = 2
			resp.Total = 3
			resp.Embedded.Concepts = []escoConcept{
				{URI: "http://data.europa.eu/esco/skill/3", PrefLabel: "Python", Definition: "Python programming language", ConceptType: "skill"},
			}
		default:
			resp.Total = 3
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(resp)
	}))
	defer srv.Close()

	p := newTestESCOProvider(t, srv, []string{"en"})
	entries, err := p.Fetch(context.Background())
	if err != nil {
		t.Fatalf("Fetch() error = %v", err)
	}

	if len(entries) != 3 {
		t.Fatalf("Fetch() returned %d entries, want 3", len(entries))
	}

	// Verify first entry
	if entries[0].Name != "Go" {
		t.Errorf("entries[0].Name = %q, want %q", entries[0].Name, "Go")
	}
	if entries[0].ExternalID != "http://data.europa.eu/esco/skill/1" {
		t.Errorf("entries[0].ExternalID = %q", entries[0].ExternalID)
	}
	if entries[0].TypeName != "Other" {
		t.Errorf("entries[0].TypeName = %q, want %q (skill → Other)", entries[0].TypeName, "Other")
	}

	// Verify transversal skill mapping
	if entries[1].Name != "Communication" {
		t.Errorf("entries[1].Name = %q, want %q", entries[1].Name, "Communication")
	}
	if entries[1].TypeName != "Transversal Skill" {
		t.Errorf("entries[1].TypeName = %q, want %q", entries[1].TypeName, "Transversal Skill")
	}

	// Verify pagination reached page 2
	if page != 2 {
		t.Errorf("pagination stopped at page %d, want 2", page)
	}
}

func TestESCOProvider_Fetch_MultipleLanguages(t *testing.T) {
	langsSeen := map[string]bool{}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		lang := r.URL.Query().Get("language")
		langsSeen[lang] = true

		resp := escoResponse{Total: 1}
		resp.Embedded.Concepts = []escoConcept{
			{URI: "http://data.europa.eu/esco/skill/" + lang, PrefLabel: "Skill-" + lang, ConceptType: "skill"},
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(resp)
	}))
	defer srv.Close()

	p := newTestESCOProvider(t, srv, []string{"en", "fr"})
	entries, err := p.Fetch(context.Background())
	if err != nil {
		t.Fatalf("Fetch() error = %v", err)
	}

	if !langsSeen["en"] || !langsSeen["fr"] {
		t.Errorf("expected both en and fr to be fetched, got: %v", langsSeen)
	}
	if len(entries) != 2 {
		t.Errorf("Fetch() returned %d entries, want 2 (one per language)", len(entries))
	}
}

func TestESCOProvider_Fetch_HTTPError(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusInternalServerError)
	}))
	defer srv.Close()

	p := newTestESCOProvider(t, srv, []string{"en"})
	_, err := p.Fetch(context.Background())
	if err == nil {
		t.Fatal("Fetch() should return error on HTTP 500")
	}
	if !strings.Contains(err.Error(), "500") {
		t.Errorf("error should mention status 500, got: %v", err)
	}
}

func TestESCOProvider_Fetch_ContextCancelled(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Simulate slow response
		time.Sleep(200 * time.Millisecond)
		resp := escoResponse{Total: 0}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(resp)
	}))
	defer srv.Close()

	p := newTestESCOProvider(t, srv, []string{"en"})
	ctx, cancel := context.WithTimeout(context.Background(), 50*time.Millisecond)
	defer cancel()

	_, err := p.Fetch(ctx)
	if err == nil {
		t.Fatal("Fetch() should return error when context is cancelled")
	}
}

func TestESCOProvider_Fetch_EmptyResponse(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		resp := escoResponse{Total: 0}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(resp)
	}))
	defer srv.Close()

	p := newTestESCOProvider(t, srv, []string{"en"})
	entries, err := p.Fetch(context.Background())
	if err != nil {
		t.Fatalf("Fetch() error = %v", err)
	}
	if len(entries) != 0 {
		t.Errorf("Fetch() returned %d entries, want 0", len(entries))
	}
}

func TestESCOProvider_mapConceptType(t *testing.T) {
	tests := []struct {
		conceptType string
		want        string
	}{
		{"transversalSkill", "Transversal Skill"},
		{"transversal skill", "Transversal Skill"},
		{"skill", "Other"},
		{"knowledge", "Other"},
		{"language", "Other"},
		{"", "Other"},
		{"unknown", "Other"},
	}
	for _, tt := range tests {
		t.Run(fmt.Sprintf("conceptType=%q", tt.conceptType), func(t *testing.T) {
			got := mapConceptType(tt.conceptType)
			if got != tt.want {
				t.Errorf("mapConceptType(%q) = %q, want %q", tt.conceptType, got, tt.want)
			}
		})
	}
}
