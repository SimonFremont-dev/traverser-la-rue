package api

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/models"
	"github.com/SimonFremont-dev/traverser-la-rue/internal/service"
	"github.com/gorilla/mux"
	"github.com/stretchr/testify/assert"
)

// Test.NewHandlers tests the NewHandlers function.
func TestNewHandlers(t *testing.T) {
	t.Run("creates handlers with service", func(t *testing.T) {
		svc := service.NewService(nil, nil)
		handlers := NewHandlers(svc)

		assert.NotNil(t, handlers)
		assert.NotNil(t, handlers.service)
	})
}

// Test.Handlers_ExtractKeywords tests the extractKeywords handler.
func TestHandlers_ExtractKeywords(t *testing.T) {
	t.Run("extracts keywords from POST request", func(t *testing.T) {
		svc := service.NewService(nil, nil)
		handlers := NewHandlers(svc)

		requestBody := models.KeywordExtractionRequest{
			Text: "Python JavaScript Docker Kubernetes",
		}
		jsonData, _ := json.Marshal(requestBody)

		req := httptest.NewRequest("POST", "/api/extract-keywords", bytes.NewBuffer(jsonData))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()

		handlers.extractKeywords(rr, req)

		assert.Equal(t, http.StatusOK, rr.Code)
		assert.Equal(t, "application/json", rr.Header().Get("Content-Type"))

		var response models.KeywordExtractionResponse
		err := json.Unmarshal(rr.Body.Bytes(), &response)
		assert.NoError(t, err)
		assert.NotEmpty(t, response.Keywords)
		assert.GreaterOrEqual(t, len(response.Keywords), 4)
	})

	t.Run("returns bad request for invalid JSON", func(t *testing.T) {
		svc := service.NewService(nil, nil)
		handlers := NewHandlers(svc)

		req := httptest.NewRequest("POST", "/api/extract-keywords", bytes.NewBuffer([]byte("invalid json")))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()

		handlers.extractKeywords(rr, req)

		assert.Equal(t, http.StatusBadRequest, rr.Code)
	})

	t.Run("returns OK with empty keywords for empty text", func(t *testing.T) {
		svc := service.NewService(nil, nil)
		handlers := NewHandlers(svc)

		requestBody := models.KeywordExtractionRequest{
			Text: "",
		}
		jsonData, _ := json.Marshal(requestBody)

		req := httptest.NewRequest("POST", "/api/extract-keywords", bytes.NewBuffer(jsonData))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()

		handlers.extractKeywords(rr, req)

		assert.Equal(t, http.StatusOK, rr.Code)

		var response models.KeywordExtractionResponse
		json.Unmarshal(rr.Body.Bytes(), &response)
		assert.Empty(t, response.Keywords)
	})
}

// Test.Handlers_HealthCheck tests the healthCheck handler.
func TestHandlers_HealthCheck(t *testing.T) {
	t.Run("returns healthy status", func(t *testing.T) {
		svc := service.NewService(nil, nil)
		handlers := NewHandlers(svc)

		req := httptest.NewRequest("GET", "/api/health", nil)
		rr := httptest.NewRecorder()

		handlers.healthCheck(rr, req)

		assert.Equal(t, http.StatusOK, rr.Code)
		assert.Equal(t, "application/json", rr.Header().Get("Content-Type"))

		var response map[string]interface{}
		json.Unmarshal(rr.Body.Bytes(), &response)
		assert.Equal(t, "healthy", response["status"])
		assert.NotEmpty(t, response["time"])
		assert.Equal(t, "Backend is running", response["message"])
	})
}

// Test.Handlers_ServeIndex tests the serveIndex handler.
func TestHandlers_ServeIndex(t *testing.T) {
	t.Run("serves index.html", func(t *testing.T) {
		svc := service.NewService(nil, nil)
		handlers := NewHandlers(svc)

		req := httptest.NewRequest("GET", "/", nil)
		rr := httptest.NewRecorder()

		handlers.serveIndex(rr, req)

		// We just check that it doesn't panic
		assert.NotEqual(t, http.StatusInternalServerError, rr.Code)
	})
}

// Test.Handlers_MatchProfile tests the matchProfile handler.
func TestHandlers_MatchProfile(t *testing.T) {
	t.Run("returns bad request for invalid JSON", func(t *testing.T) {
		svc := service.NewService(nil, nil)
		handlers := NewHandlers(svc)

		req := httptest.NewRequest("POST", "/api/match", bytes.NewBuffer([]byte("invalid json")))
		req.Header.Set("Content-Type", "application/json")

		rr := httptest.NewRecorder()

		handlers.matchProfile(rr, req)

		assert.Equal(t, http.StatusBadRequest, rr.Code)
	})
}

// Test.SetupRoutes tests the SetupRoutes function.
func TestSetupRoutes(t *testing.T) {
	t.Run("sets up all routes", func(t *testing.T) {
		svc := service.NewService(nil, nil)
		handlers := NewHandlers(svc)

		router := mux.NewRouter()
		handlers.SetupRoutes(router)

		assert.NotNil(t, router)
	})
}

// Test.Handlers_FetchURL tests the fetchURL handler.
func TestHandlers_FetchURL(t *testing.T) {
	t.Run("returns error for missing URL parameter", func(t *testing.T) {
		svc := service.NewService(nil, nil)
		handlers := NewHandlers(svc)

		req := httptest.NewRequest("GET", "/api/fetch-url", nil)
		rr := httptest.NewRecorder()

		handlers.fetchURL(rr, req)

		assert.Equal(t, http.StatusBadRequest, rr.Code)
	})

	t.Run("handles LinkedIn URL", func(t *testing.T) {
		svc := service.NewService(nil, nil)
		handlers := NewHandlers(svc)

		req := httptest.NewRequest("GET", "/api/fetch-url?url=https://linkedin.com/jobs/view/123", nil)
		rr := httptest.NewRecorder()

		handlers.fetchURL(rr, req)

		assert.Equal(t, http.StatusOK, rr.Code)
		assert.Equal(t, "application/json", rr.Header().Get("Content-Type"))

		var response map[string]interface{}
		json.Unmarshal(rr.Body.Bytes(), &response)
		assert.Contains(t, response, "error")
	})
}
