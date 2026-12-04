package config

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/assert"
)

// Test.DefaultConfig tests the DefaultConfig function.
func TestDefaultConfig(t *testing.T) {
	t.Run("returns non-nil config", func(t *testing.T) {
		config := DefaultConfig()
		assert.NotNil(t, config)
	})

	t.Run("returns expected default values", func(t *testing.T) {
		config := DefaultConfig()
		assert.Equal(t, "8080", config.Port)
		assert.Equal(t, "data/personal.db", config.SQLitePath)
		assert.Equal(t, "", config.SQLDSN)
		assert.NotEmpty(t, config.KeywordCategories)
	})

	t.Run("returns expected keyword categories", func(t *testing.T) {
		config := DefaultConfig()
		expectedCategories := []string{
			"programming", "tools", "frameworks", "databases", "cloud",
			"devops", "network", "security", "methodologies", "testing",
		}
		assert.Equal(t, expectedCategories, config.KeywordCategories)
	})
}

// Test.LoadConfig tests the LoadConfig function.
func TestLoadConfig(t *testing.T) {
	t.Run("loads default config when file does not exist", func(t *testing.T) {
		config, err := LoadConfig("/nonexistent/path/config.json")
		assert.NoError(t, err)
		assert.NotNil(t, config)
		assert.Equal(t, "8080", config.Port)
	})

	t.Run("loads config from valid JSON file", func(t *testing.T) {
		// Create a temporary config file
		tmpDir := t.TempDir()
		configPath := filepath.Join(tmpDir, "test-config.json")

		configData := map[string]interface{}{
			"port":        "9090",
			"sqlite_path": "/custom/path.db",
			"sql_dsn":     "host=localhost dbname=test",
		}

		file, err := json.MarshalIndent(configData, "", "  ")
		assert.NoError(t, err)

		err = os.WriteFile(configPath, file, 0644)
		assert.NoError(t, err)

		config, err := LoadConfig(configPath)
		assert.NoError(t, err)
		assert.NotNil(t, config)
		assert.Equal(t, "9090", config.Port)
		assert.Equal(t, "/custom/path.db", config.SQLitePath)
		assert.Equal(t, "host=localhost dbname=test", config.SQLDSN)
	})

	t.Run("returns error when file is invalid JSON", func(t *testing.T) {
		// Create a temporary invalid JSON file
		tmpDir := t.TempDir()
		configPath := filepath.Join(tmpDir, "invalid-config.json")

		invalidJSON := "{ invalid json }"
		err := os.WriteFile(configPath, []byte(invalidJSON), 0644)
		assert.NoError(t, err)

		config, err := LoadConfig(configPath)
		// Should return error for invalid JSON
		assert.Error(t, err)
		// But still returns default config
		assert.NotNil(t, config)
		assert.Equal(t, "8080", config.Port)
	})

	t.Run("merges file config with defaults", func(t *testing.T) {
		// Create a temporary config file with only some fields
		tmpDir := t.TempDir()
		configPath := filepath.Join(tmpDir, "partial-config.json")

		configData := map[string]interface{}{
			"port": "7070",
		}

		file, err := json.MarshalIndent(configData, "", "  ")
		assert.NoError(t, err)

		err = os.WriteFile(configPath, file, 0644)
		assert.NoError(t, err)

		config, err := LoadConfig(configPath)
		assert.NoError(t, err)
		assert.NotNil(t, config)
		assert.Equal(t, "7070", config.Port)
		assert.Equal(t, "data/personal.db", config.SQLitePath) // Should use default
	})
}

// Test.LoadFromEnv tests the LoadFromEnv function.
func TestLoadFromEnv(t *testing.T) {
	t.Run("returns default config when no env vars set", func(t *testing.T) {
		// Clear relevant environment variables
		os.Unsetenv("PORT")
		os.Unsetenv("SQLITE_PATH")
		os.Unsetenv("SQL_DSN")

		config := LoadFromEnv()
		assert.NotNil(t, config)
		assert.Equal(t, "8080", config.Port)
		assert.Equal(t, "data/personal.db", config.SQLitePath)
	})

	t.Run("loads port from environment", func(t *testing.T) {
		os.Setenv("PORT", "3000")
		defer os.Unsetenv("PORT")

		config := LoadFromEnv()
		assert.Equal(t, "3000", config.Port)
	})

	t.Run("loads sqlite path from environment", func(t *testing.T) {
		os.Setenv("SQLITE_PATH", "/env/path.db")
		defer os.Unsetenv("SQLITE_PATH")

		config := LoadFromEnv()
		assert.Equal(t, "/env/path.db", config.SQLitePath)
	})

	t.Run("loads sql DSN from environment", func(t *testing.T) {
		os.Setenv("SQL_DSN", "host=env-host dbname=env-db")
		defer os.Unsetenv("SQL_DSN")

		config := LoadFromEnv()
		assert.Equal(t, "host=env-host dbname=env-db", config.SQLDSN)
	})

	t.Run("loads all from environment", func(t *testing.T) {
		os.Setenv("PORT", "4000")
		os.Setenv("SQLITE_PATH", "/env/all/path.db")
		os.Setenv("SQL_DSN", "host=env-host dbname=env-db")
		defer func() {
			os.Unsetenv("PORT")
			os.Unsetenv("SQLITE_PATH")
			os.Unsetenv("SQL_DSN")
		}()

		config := LoadFromEnv()
		assert.Equal(t, "4000", config.Port)
		assert.Equal(t, "/env/all/path.db", config.SQLitePath)
		assert.Equal(t, "host=env-host dbname=env-db", config.SQLDSN)
	})
}

// Test.ConfigJSON tests JSON serialization of Config.
func TestConfigJSON(t *testing.T) {
	t.Run("serializes config to JSON", func(t *testing.T) {
		config := DefaultConfig()
		config.Port = "9090"

		jsonData, err := json.Marshal(config)
		assert.NoError(t, err)
		assert.Contains(t, string(jsonData), `"port":"9090"`)
		assert.Contains(t, string(jsonData), `"sqlite_path":"data/personal.db"`)
		assert.Contains(t, string(jsonData), `"keyword_categories"`)
	})

	t.Run("deserializes config from JSON", func(t *testing.T) {
		jsonStr := `{
			"port": "5050",
			"sqlite_path": "/test/path.db",
			"keyword_categories": ["test1", "test2"]
		}`
		var config Config
		err := json.Unmarshal([]byte(jsonStr), &config)
		assert.NoError(t, err)
		assert.Equal(t, "5050", config.Port)
		assert.Equal(t, "/test/path.db", config.SQLitePath)
		assert.Equal(t, []string{"test1", "test2"}, config.KeywordCategories)
	})
}
