package keyword

import (
	"slices"
	"testing"
)

func testSkillNames() []string {
	return []string{
		"go", "golang", "rust", "java", "c", "c++", "python",
		"docker", "kubernetes", "kafka", "rabbitmq", "microservices",
		"documentation", "r",
	}
}

func TestExtractTechnicalKeywordsFindsGo(t *testing.T) {
	e := NewExtractor(map[string][]string{})
	text := "Lead Developer Go, équipe Go, codebase Go, écosystème Go, 5 ans d'expérience en développement Go"
	kws := e.ExtractTechnicalKeywords(text, testSkillNames())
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
	kws := e.ExtractTechnicalKeywords(text, testSkillNames())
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

func TestExtractTechnicalKeywordsEmptySkills(t *testing.T) {
	e := NewExtractor(map[string][]string{})
	kws := e.ExtractTechnicalKeywords("Go and Docker everywhere", nil)
	if len(kws) != 0 {
		t.Errorf("expected no keywords with empty skill list, got %v", kws)
	}
}

func TestLevenshteinSimilarity(t *testing.T) {
	tests := []struct {
		a, b string
		want float64
	}{
		{"go", "go", 1.0},
		{"go", "golang", 0.333},
		{"golang", "go", 0.333},
		{"docker", "docker", 1.0},
		{"doker", "docker", 0.833},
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
	if levenshteinSimilarity("go", "golang") >= matchThreshold {
		t.Error("go should not match golang at 90% threshold")
	}
	if levenshteinSimilarity("doker", "docker") >= matchThreshold {
		t.Error("doker should not match docker at 90% threshold")
	}
	if levenshteinSimilarity("docker", "docker") < matchThreshold {
		t.Error("docker should match docker")
	}
}

func TestExtractTechnicalKeywordsCaseInsensitive(t *testing.T) {
	e := NewExtractor(map[string][]string{})
	// DB skill names have mixed case ("Go", "Docker"), offer text is lowercased
	skills := []string{"Go", "Docker", "Kafka"}
	kws := e.ExtractTechnicalKeywords("we use go and DOCKER and kafka", skills)
	want := map[string]bool{"Go": false, "Docker": false, "Kafka": false}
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

func TestExtractTechnicalKeywordsCppNotC(t *testing.T) {
	e := NewExtractor(map[string][]string{})
	skills := []string{"C", "C++", "C#", "Go"}
	// Offer mentions C++ — should detect "C++", NOT "C"
	kws := e.ExtractTechnicalKeywords("We need a C++ developer with Go experience", skills)
	found := map[string]bool{}
	for _, kw := range kws {
		found[kw] = true
	}
	if !found["C++"] {
		t.Errorf("expected C++ in extracted keywords, got %v", kws)
	}
	if found["C"] {
		t.Errorf("C should NOT be detected when offer says C++, got %v", kws)
	}
	if !found["Go"] {
		t.Errorf("expected Go in extracted keywords, got %v", kws)
	}
}

func TestExtractTechnicalKeywordsCNotCpp(t *testing.T) {
	e := NewExtractor(map[string][]string{})
	skills := []string{"C", "C++", "C#"}
	// Offer mentions plain C — should detect "C", NOT "C++"
	kws := e.ExtractTechnicalKeywords("We need a C developer", skills)
	found := map[string]bool{}
	for _, kw := range kws {
		found[kw] = true
	}
	if !found["C"] {
		t.Errorf("expected C in extracted keywords, got %v", kws)
	}
	if found["C++"] {
		t.Errorf("C++ should NOT be detected when offer says C, got %v", kws)
	}
}

func TestExtractTechnicalKeywordsCSharp(t *testing.T) {
	e := NewExtractor(map[string][]string{})
	skills := []string{"C", "C++", "C#"}
	kws := e.ExtractTechnicalKeywords("We need a C# developer", skills)
	found := map[string]bool{}
	for _, kw := range kws {
		found[kw] = true
	}
	if !found["C#"] {
		t.Errorf("expected C# in extracted keywords, got %v", kws)
	}
	if found["C"] || found["C++"] {
		t.Errorf("neither C nor C++ should be detected when offer says C#, got %v", kws)
	}
}

func TestExtractTechnicalKeywordsMultiWordPhrase(t *testing.T) {
	e := NewExtractor(map[string][]string{})
	skills := []string{"Clean Architecture", "Go", "Docker"}
	text := "We follow Clean Architecture principles and use Go with Docker."
	kws := e.ExtractTechnicalKeywords(text, skills)
	for _, want := range []string{"Clean Architecture", "Go", "Docker"} {
		if !slices.Contains(kws, want) {
			t.Errorf("expected %q in extracted keywords, got %v", want, kws)
		}
	}
}

func TestExtractTechnicalKeywordsMultiWordNotSubstring(t *testing.T) {
	e := NewExtractor(map[string][]string{})
	skills := []string{"Clean Architecture"}
	// "clean arch" should NOT match "clean architecture"
	text := "The clean arch of the building is nice."
	kws := e.ExtractTechnicalKeywords(text, skills)
	if len(kws) != 0 {
		t.Errorf("expected no match for partial phrase, got %v", kws)
	}
}

func TestExtractTechnicalKeywordsMultiWordCaseInsensitive(t *testing.T) {
	e := NewExtractor(map[string][]string{})
	skills := []string{"Machine Learning"}
	text := "We do MACHINE LEARNING at work."
	kws := e.ExtractTechnicalKeywords(text, skills)
	found := false
	for _, kw := range kws {
		if kw == "Machine Learning" {
			found = true
		}
	}
	if !found {
		t.Errorf("expected 'Machine Learning' in extracted keywords, got %v", kws)
	}
}
