//nolint:exhaustruct,exhaustruct_v5 // test fixtures use partial structs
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

// newTestESCOProvider creates an ESCOProvider pointing at a test server.
func newTestESCOProvider(t *testing.T, server *httptest.Server, langs []string) *ESCOProvider {
	t.Helper()

	return NewESCOProvider(ESCOConfig{
		BaseURL:    server.URL,
		Langs:      langs,
		Version:    "v1.2.1-test",
		HTTPClient: &http.Client{Timeout: 5 * time.Second},
		PageDelay:  0,
	})
}

// escoTestResponse builds a response matching the real ESCO API format.
func escoTestResponse(concepts []escoConceptRef, embedded map[string]escoConceptDetail, total int) map[string]any {
	return map[string]any{
		"count":     len(concepts),
		"total":     total,
		"concepts":  concepts,
		"_embedded": embedded,
	}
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
	page := 0
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		offset := r.URL.Query().Get("offset")
		lang := r.URL.Query().Get("language")

		if lang != "en" {
			t.Errorf("language = %q, want %q", lang, "en")
		}

		var resp map[string]any
		switch offset {
		case "0":
			page = 1
			resp = escoTestResponse(
				[]escoConceptRef{
					{URI: "http://data.europa.eu/esco/skill/1"},
					{URI: "http://data.europa.eu/esco/skill/2"},
				},
				map[string]escoConceptDetail{
					"http://data.europa.eu/esco/skill/1": {URI: "http://data.europa.eu/esco/skill/1", Title: "Go", PreferredLabel: json.RawMessage(`{"en":"Go"}`), Description: json.RawMessage(`{"en":"Go programming language"}`)},
					"http://data.europa.eu/esco/skill/2": {URI: "http://data.europa.eu/esco/skill/2", Title: "Communication", PreferredLabel: json.RawMessage(`{"en":"Communication"}`), Description: json.RawMessage(`{"en":"Convey information"}`)},
				},
				3,
			)
		case "2":
			page = 2
			resp = escoTestResponse(
				[]escoConceptRef{{URI: "http://data.europa.eu/esco/skill/3"}},
				map[string]escoConceptDetail{
					"http://data.europa.eu/esco/skill/3": {URI: "http://data.europa.eu/esco/skill/3", Title: "Python", PreferredLabel: json.RawMessage(`{"en":"Python"}`)},
				},
				3,
			)
		default:
			resp = escoTestResponse(nil, nil, 3)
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
	if entries[0].Name != "Go" {
		t.Errorf("entries[0].Name = %q, want %q", entries[0].Name, "Go")
	}
	if entries[0].ExternalID != "http://data.europa.eu/esco/skill/1" {
		t.Errorf("entries[0].ExternalID = %q", entries[0].ExternalID)
	}
	if entries[0].Description != "Go programming language" {
		t.Errorf("entries[0].Description = %q", entries[0].Description)
	}
	if page != 2 {
		t.Errorf("pagination stopped at page %d, want 2", page)
	}
}

func TestESCOProvider_Fetch_MultipleLanguages(t *testing.T) {
	langsSeen := map[string]bool{}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		lang := r.URL.Query().Get("language")
		langsSeen[lang] = true

		resp := escoTestResponse(
			[]escoConceptRef{{URI: "http://data.europa.eu/esco/skill/" + lang}},
			map[string]escoConceptDetail{
				"http://data.europa.eu/esco/skill/" + lang: {URI: "http://data.europa.eu/esco/skill/" + lang, Title: "Skill-" + lang, PreferredLabel: json.RawMessage(`{"` + lang + `":"Skill-` + lang + `"}`)},
			},
			1,
		)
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
		t.Errorf("expected both en and fr, got: %v", langsSeen)
	}
	if len(entries) != 2 {
		t.Errorf("Fetch() returned %d entries, want 2", len(entries))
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
		time.Sleep(200 * time.Millisecond)
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(escoTestResponse(nil, nil, 0))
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
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(escoTestResponse(nil, nil, 0))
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

func TestESCOProvider_Fetch_UsesPreferredLabelOverTitle(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		resp := escoTestResponse(
			[]escoConceptRef{{URI: "http://x/skill/1"}},
			map[string]escoConceptDetail{
				"http://x/skill/1": {
					URI:            "http://x/skill/1",
					Title:          "internal-title",
					PreferredLabel: json.RawMessage(`{"en":"Human Readable Name"}`),
				},
			},
			1,
		)
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(resp)
	}))
	defer srv.Close()

	p := newTestESCOProvider(t, srv, []string{"en"})
	entries, _ := p.Fetch(context.Background())
	if entries[0].Name != "Human Readable Name" {
		t.Errorf("Name = %q, want preferredLabel over title", entries[0].Name)
	}
}

func TestMapConceptType(t *testing.T) {
	tests := []struct {
		input string
		want  string
	}{
		{"transversalSkill", "Transversal Skill"},
		{"skill", typeOther},
		{"", typeOther},
	}
	for _, tt := range tests {
		t.Run(fmt.Sprintf("input=%q", tt.input), func(t *testing.T) {
			got := mapConceptType(tt.input)
			if got != tt.want {
				t.Errorf("mapConceptType(%q) = %q, want %q", tt.input, got, tt.want)
			}
		})
	}
}
