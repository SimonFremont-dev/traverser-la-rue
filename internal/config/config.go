package config

import (
	"encoding/json"
	"os"
	"strings"
)

// Config holds application configuration
//
//nolint:tagliatelle // snake_case json tags are the API contract
type Config struct {
	Port              string          `json:"port"`
	SQLitePath        string          `json:"sqlite_path"`
	SQLDSN            string          `json:"sql_dsn,omitempty"`
	KeywordCategories []string        `json:"keyword_categories"`
	SkillSync         SkillSyncConfig `json:"skill_sync"`
}

// envTrue is the string value for boolean true in env vars.
const envTrue = "true"

// SkillSyncConfig configures the official skill dictionary sync
// (ESCO, ROME 4.0, O*NET) into the PostgreSQL skills dictionary.
//
//nolint:tagliatelle // snake_case json tags are the env contract
type SkillSyncConfig struct {
	OnStartup   bool     `json:"on_startup"`
	ESCOEnabled bool     `json:"esco_enabled"`
	ESCOLangs   []string `json:"esco_langs"`
	ROMEEnabled bool     `json:"rome_enabled"`
	ROMEToken   string   `json:"rome_token,omitempty"`
	ONETEnabled bool     `json:"onet_enabled"`
	ONETEmail   string   `json:"onet_email,omitempty"`
	ONETAPIKey  string   `json:"onet_api_key,omitempty"`
}

// DefaultConfig returns default configuration.
func DefaultConfig() *Config {
	return &Config{
		Port:       "8080",
		SQLitePath: "data/personal.db",
		SQLDSN:     "", // Will be configured via env for SQL database
		KeywordCategories: []string{
			"programming",
			"tools",
			"frameworks",
			"databases",
			"cloud",
			"devops",
			"network",
			"security",
			"methodologies",
			"testing",
		},
		SkillSync: SkillSyncConfig{ //nolint:exhaustruct,exhaustruct_v5 // defaults only set relevant fields
			OnStartup:   false,
			ESCOEnabled: true,
			ESCOLangs:   []string{"en", "fr"},
			ROMEEnabled: false,
			ONETEnabled: false,
		},
	}
}

// LoadConfig loads configuration from file or uses defaults.
func LoadConfig(path string) (*Config, error) {
	config := DefaultConfig()

	if _, err := os.Stat(path); os.IsNotExist(err) {
		return config, nil
	}

	data, err := os.ReadFile(path)
	if err != nil {
		return config, err
	}

	if err := json.Unmarshal(data, config); err != nil {
		return config, err
	}

	return config, nil
}

// LoadFromEnv loads configuration from environment variables.
func LoadFromEnv() *Config {
	config := DefaultConfig()

	if port := os.Getenv("PORT"); port != "" {
		config.Port = port
	}

	if sqlitePath := os.Getenv("SQLITE_PATH"); sqlitePath != "" {
		config.SQLitePath = sqlitePath
	}

	if sqlDSN := os.Getenv("SQL_DSN"); sqlDSN != "" {
		config.SQLDSN = sqlDSN
	}

	// Skill sync configuration
	if v := os.Getenv("SKILL_SYNC_ON_STARTUP"); v == envTrue {
		config.SkillSync.OnStartup = true
	}
	if v := os.Getenv("SKILL_SYNC_ESCO_ENABLED"); v == "false" {
		config.SkillSync.ESCOEnabled = false
	}
	if v := os.Getenv("SKILL_SYNC_ESCO_LANG"); v != "" {
		config.SkillSync.ESCOLangs = strings.Split(v, ",")
		for i, l := range config.SkillSync.ESCOLangs {
			config.SkillSync.ESCOLangs[i] = strings.TrimSpace(l)
		}
	}
	if v := os.Getenv("SKILL_SYNC_ROME_ENABLED"); v == envTrue {
		config.SkillSync.ROMEEnabled = true
	}
	if v := os.Getenv("ROME_API_TOKEN"); v != "" {
		config.SkillSync.ROMEToken = v
	}
	if v := os.Getenv("SKILL_SYNC_ONET_ENABLED"); v == envTrue {
		config.SkillSync.ONETEnabled = true
	}
	if v := os.Getenv("ONET_API_EMAIL"); v != "" {
		config.SkillSync.ONETEmail = v
	}
	if v := os.Getenv("ONET_API_KEY"); v != "" {
		config.SkillSync.ONETAPIKey = v
	}

	return config
}
