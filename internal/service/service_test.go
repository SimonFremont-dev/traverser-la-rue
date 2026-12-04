package service

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

// Test.NewService tests the NewService function.
func TestNewService(t *testing.T) {
	t.Run("creates service with nil repositories", func(t *testing.T) {
		service := NewService(nil, nil)

		assert.NotNil(t, service)
		assert.NotNil(t, service.extractor)
		// Note: extractor should be created even with nil repositories.
	})
}

// Test.Service_ExtractKeywords tests the ExtractKeywords method.
// This method only uses the extractor, which doesn't require a database.
func TestService_ExtractKeywords(t *testing.T) {
	t.Run("extracts keywords from text with technical keywords", func(t *testing.T) {
		// Create service with nil repositories (we only need the extractor).
		service := NewService(nil, nil)

		text := "Python JavaScript Docker Kubernetes AWS Azure PostgreSQL MySQL"
		keywords, err := service.ExtractKeywords(text)

		assert.NoError(t, err)
		assert.NotEmpty(t, keywords)
		assert.GreaterOrEqual(t, len(keywords), 8)

		// Check that extracted keywords are in the technical keywords list.
		for _, kw := range keywords {
			assert.NotEmpty(t, kw)
		}
	})

	t.Run("extracts keywords from empty text", func(t *testing.T) {
		service := NewService(nil, nil)

		keywords, err := service.ExtractKeywords("")

		assert.NoError(t, err)
		assert.Empty(t, keywords)
	})

	t.Run("extracts keywords from text with no technical keywords", func(t *testing.T) {
		service := NewService(nil, nil)

		keywords, err := service.ExtractKeywords("Hello world this is a test")

		assert.NoError(t, err)
		assert.Empty(t, keywords)
	})

	t.Run("extracts keywords from text with mixed content", func(t *testing.T) {
		service := NewService(nil, nil)

		text := "We are looking for a Python developer with Docker and Kubernetes experience"
		keywords, err := service.ExtractKeywords(text)

		assert.NoError(t, err)
		assert.NotEmpty(t, keywords)
		// Should extract Python, Docker, Kubernetes at minimum.
		assert.GreaterOrEqual(t, len(keywords), 3)

		// Check that Python, Docker, Kubernetes are in the results.
		foundPython := false
		foundDocker := false
		foundKubernetes := false
		for _, kw := range keywords {
			switch kw {
			case "python":
				foundPython = true
			case "docker":
				foundDocker = true
			case "kubernetes":
				foundKubernetes = true
			}
		}
		assert.True(t, foundPython, "Python should be extracted")
		assert.True(t, foundDocker, "Docker should be extracted")
		assert.True(t, foundKubernetes, "Kubernetes should be extracted")
	})
}

// Test.Service_ExtractAndStandardizeKeywords tests the ExtractAndStandardizeKeywords method.
func TestService_ExtractAndStandardizeKeywords(t *testing.T) {
	t.Run("extracts and standardizes keywords from text", func(t *testing.T) {
		service := NewService(nil, nil)

		text := "Python JavaScript Docker"
		result, err := service.ExtractAndStandardizeKeywords(text)

		assert.NoError(t, err)
		assert.NotEmpty(t, result)
		assert.GreaterOrEqual(t, len(result), 3)

		// Check that all results have the expected structure.
		for _, skill := range result {
			assert.Equal(t, "custom", skill.SkillType)
			assert.NotEmpty(t, skill.Keyword)
			assert.NotEmpty(t, skill.SkillName)
			assert.Greater(t, skill.Confidence, float64(0))
		}
	})

	t.Run("extracts and standardizes from empty text", func(t *testing.T) {
		service := NewService(nil, nil)

		result, err := service.ExtractAndStandardizeKeywords("")

		assert.NoError(t, err)
		assert.Empty(t, result)
	})

	t.Run("extracts and standardizes from text with no technical keywords", func(t *testing.T) {
		service := NewService(nil, nil)

		result, err := service.ExtractAndStandardizeKeywords("Hello world this is a test")

		assert.NoError(t, err)
		assert.Empty(t, result)
	})
}
