package keyword

import (
	"testing"
)

func TestExtractTechnicalKeywordsFindsGo(t *testing.T) {
	e := NewExtractor(map[string][]string{})
	text := "Lead Developer Go, équipe Go, codebase Go, écosystème Go, 5 ans d'expérience en développement Go"
	kws := e.ExtractTechnicalKeywords(text)
	found := false
	for _, kw := range kws {
		if kw == "go" {
			found = true
		}
	}
	if !found {
		t.Errorf("expected 'go' in extracted keywords, got %v", kws)
	}
}

func TestExtractTechnicalKeywordsFrenchOffer(t *testing.T) {
	e := NewExtractor(map[string][]string{})
	text := "Lead Developer Go avec 5 développeurs, Clean Architecture, Kafka, RabbitMQ, microservices, haute disponibilité"
	kws := e.ExtractTechnicalKeywords(text)
	want := map[string]bool{"go": false, "kafka": false, "rabbitmq": false, "microservices": false}
	for _, kw := range kws {
		if _, ok := want[kw]; ok {
			want[kw] = true
		}
	}
	for kw, found := range want {
		if !found {
			t.Errorf("expected %q in extracted keywords, got %v", kw, kws)
		}
	}
}

func TestLevenshteinSimilarity(t *testing.T) {
	tests := []struct {
		a, b string
		want float64
	}{
		{"go", "go", 1.0},
		{"go", "golang", 0.333}, // 1 - 4/6
		{"golang", "go", 0.333}, // symmetric
		{"docker", "docker", 1.0},
		{"doker", "docker", 0.833}, // 1 - 1/6
		{"", "", 1.0},
		{"abc", "", 0.0},
	}
	for _, tt := range tests {
		got := levenshteinSimilarity(tt.a, tt.b)
		if got < tt.want-0.01 || got > tt.want+0.01 {
			t.Errorf("levenshteinSimilarity(%q, %q) = %f, want ~%f", tt.a, tt.b, got, tt.want)
		}
	}
}

func TestLevenshteinDistance(t *testing.T) {
	if d := levenshteinDistance("kitten", "sitting"); d != 3 {
		t.Errorf("levenshteinDistance(kitten, sitting) = %d, want 3", d)
	}
	if d := levenshteinDistance("", ""); d != 0 {
		t.Errorf("levenshteinDistance(empty, empty) = %d, want 0", d)
	}
}

func TestExtractKeywordsMinLengthOne(t *testing.T) {
	e := NewExtractor(map[string][]string{})
	kws := e.ExtractKeywords("I use go and c and r")
	joined := ""
	for _, k := range kws {
		joined += k + ","
	}
	// "i" is a common word? No, "i" is not in the common list. But "go", "c", "r" should be present.
	for _, want := range []string{"go", "c", "r"} {
		found := false
		for _, k := range kws {
			if k == want {
				found = true
			}
		}
		if !found {
			t.Errorf("expected %q in raw keywords, got %v", want, kws)
		}
	}
}

func TestMatchThreshold90Percent(t *testing.T) {
	// "golang" vs "go" = 2/6 = 33% similarity → no match
	if levenshteinSimilarity("go", "golang") >= matchThreshold {
		t.Error("go should not match golang at 90% threshold")
	}
	// "doker" vs "docker" = 5/6 = 83% → no match
	if levenshteinSimilarity("doker", "docker") >= matchThreshold {
		t.Error("doker should not match docker at 90% threshold")
	}
	// "docke" vs "docker" = 5/6 = 83% → no match
	// "dockex" vs "docker" = 5/6 = 83% → no match
	// " dockr" vs "docker" = 5/6 → no match
	// Exact or near-exact should match
	if levenshteinSimilarity("docker", "docker") < matchThreshold {
		t.Error("docker should match docker")
	}
}
