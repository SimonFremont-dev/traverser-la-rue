package keyword

import (
	"strings"
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestNewExtractor(t *testing.T) {
	t.Run("creates extractor with empty categories", func(t *testing.T) {
		categories := map[string][]string{}
		extractor := NewExtractor(categories)
		assert.NotNil(t, extractor)
		assert.Equal(t, categories, extractor.categories)
		assert.Equal(t, 3, extractor.minLength)
		assert.Equal(t, 30, extractor.maxLength)
	})

	t.Run("creates extractor with predefined categories", func(t *testing.T) {
		categories := map[string][]string{
			"languages": {"Go", "Python", "JavaScript"},
		}
		extractor := NewExtractor(categories)
		assert.NotNil(t, extractor)
		assert.Equal(t, categories, extractor.categories)
	})
}

func TestExtractor_ExtractKeywords(t *testing.T) {
	extractor := NewExtractor(map[string][]string{})

	// Note: ExtractKeywords converts to lowercase and filters words < 3 chars
	// So "Go" becomes "go" (2 chars) and gets filtered out
	testCases := []struct {
		name     string
		text     string
		expected []string
	}{
		{
			name:     "extracts keywords from simple text",
			text:     "Python JavaScript Docker Kubernetes",
			expected: []string{"python", "javascript", "docker", "kubernetes"},
		},
		{
			name:     "handles lowercase text",
			text:     "python javascript docker kubernetes",
			expected: []string{"python", "javascript", "docker", "kubernetes"},
		},
		{
			name:     "removes special characters",
			text:     "Python, JavaScript? Docker; Kubernetes.",
			expected: []string{"python", "javascript", "docker", "kubernetes"},
		},
		{
			name:     "filters common words",
			text:     "the quick brown fox jumps over the lazy dog",
			expected: []string{"quick", "brown", "fox", "jumps", "over", "lazy", "dog"},
		},
		{
			name: "filters short words",
			text: "a b c Python Go",
			// "Go" becomes "go" (2 chars) and gets filtered out
			expected: []string{"python"},
		},
		{
			name:     "handles empty text",
			text:     "",
			expected: []string{},
		},
		{
			name:     "removes duplicates",
			text:     "Python Python Docker Docker",
			expected: []string{"python", "docker"},
		},
		{
			name:     "handles text with numbers",
			text:     "Python 123 Docker 456",
			expected: []string{"python", "123", "docker", "456"},
		},
		{
			name:     "handles newlines and tabs",
			text:     "Python\nDocker\tJavaScript",
			expected: []string{"python", "docker", "javascript"},
		},
		{
			name:     "handles multiple spaces",
			text:     "Python   Docker    JavaScript",
			expected: []string{"python", "docker", "javascript"},
		},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			result := extractor.ExtractKeywords(tc.text)
			assert.ElementsMatch(t, tc.expected, result)
		})
	}
}

func TestExtractor_ExtractTechnicalKeywords(t *testing.T) {
	extractor := NewExtractor(map[string][]string{})

	testCases := []struct {
		name     string
		text     string
		minCount int
	}{
		{
			name:     "extracts programming languages",
			text:     "Python programming and Java development with TypeScript",
			minCount: 3,
		},
		{
			name:     "extracts cloud technologies",
			text:     "AWS Azure GCP cloud services",
			minCount: 3,
		},
		{
			name:     "extracts databases",
			text:     "PostgreSQL MySQL MongoDB Redis",
			minCount: 4,
		},
		{
			name:     "handles empty text",
			text:     "",
			minCount: 0,
		},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			result := extractor.ExtractTechnicalKeywords(tc.text)
			assert.GreaterOrEqual(t, len(result), tc.minCount)
		})
	}
}

func TestContainsString(t *testing.T) {
	testCases := []struct {
		name     string
		slice    []string
		str      string
		expected bool
	}{
		{
			name:     "string in slice",
			slice:    []string{"Go", "Python", "Java"},
			str:      "Python",
			expected: true,
		},
		{
			name:     "string not in slice",
			slice:    []string{"Go", "Python", "Java"},
			str:      "C++",
			expected: false,
		},
		{
			name:     "empty slice",
			slice:    []string{},
			str:      "Go",
			expected: false,
		},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			result := containsString(tc.slice, tc.str)
			assert.Equal(t, tc.expected, result)
		})
	}
}

func TestIsCommonWord(t *testing.T) {
	testCases := []struct {
		name     string
		word     string
		expected bool
	}{
		{
			name:     "common word - the",
			word:     "the",
			expected: true,
		},
		{
			name:     "common word - and",
			word:     "and",
			expected: true,
		},
		{
			name:     "not common word - Python",
			word:     "Python",
			expected: false,
		},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			result := isCommonWord(tc.word)
			assert.Equal(t, tc.expected, result)
		})
	}
}

func TestGetTechnicalKeywords(t *testing.T) {
	keywords := getTechnicalKeywords()
	assert.Greater(t, len(keywords), 50)

	expectedKeywords := []string{"python", "javascript", "docker", "kubernetes"}
	for _, kw := range expectedKeywords {
		found := false
		for _, techKw := range keywords {
			if strings.EqualFold(kw, techKw) {
				found = true
				break
			}
		}
		assert.True(t, found, "Expected keyword %s not found", kw)
	}
}
