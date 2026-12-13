package config

import (
	"os"
	"testing"
)

func TestLoadFromEnv_SkillSyncDefaults(t *testing.T) {
	// Clear all skill-sync env vars
	for _, key := range []string{
		"SKILL_SYNC_ON_STARTUP", "SKILL_SYNC_ESCO_ENABLED", "SKILL_SYNC_ESCO_LANG",
		"SKILL_SYNC_ROME_ENABLED", "ROME_API_TOKEN",
		"SKILL_SYNC_ONET_ENABLED", "ONET_API_EMAIL", "ONET_API_KEY",
	} {
		_ = os.Unsetenv(key)
	}

	cfg := LoadFromEnv()
	if cfg.SkillSync.OnStartup {
		t.Error("OnStartup should default to false")
	}
	if !cfg.SkillSync.ESCOEnabled {
		t.Error("ESCOEnabled should default to true")
	}
	if len(cfg.SkillSync.ESCOLangs) != 2 || cfg.SkillSync.ESCOLangs[0] != "en" || cfg.SkillSync.ESCOLangs[1] != "fr" {
		t.Errorf("ESCOLangs = %v, want [en fr]", cfg.SkillSync.ESCOLangs)
	}
	if cfg.SkillSync.ROMEEnabled {
		t.Error("ROMEEnabled should default to false")
	}
	if cfg.SkillSync.ONETEnabled {
		t.Error("ONETEnabled should default to false")
	}
}

func TestLoadFromEnv_SkillSyncFromEnv(t *testing.T) {
	t.Setenv("SKILL_SYNC_ON_STARTUP", "true")
	t.Setenv("SKILL_SYNC_ESCO_ENABLED", "false")
	t.Setenv("SKILL_SYNC_ESCO_LANG", "en,de,es")
	t.Setenv("SKILL_SYNC_ROME_ENABLED", "true")
	t.Setenv("ROME_API_TOKEN", "secret-token")
	t.Setenv("SKILL_SYNC_ONET_ENABLED", "true")
	t.Setenv("ONET_API_EMAIL", "me@example.com")
	t.Setenv("ONET_API_KEY", "abc123")
	defer func() {
		for _, key := range []string{
			"SKILL_SYNC_ON_STARTUP", "SKILL_SYNC_ESCO_ENABLED", "SKILL_SYNC_ESCO_LANG",
			"SKILL_SYNC_ROME_ENABLED", "ROME_API_TOKEN",
			"SKILL_SYNC_ONET_ENABLED", "ONET_API_EMAIL", "ONET_API_KEY",
		} {
			_ = os.Unsetenv(key)
		}
	}()

	cfg := LoadFromEnv()
	if !cfg.SkillSync.OnStartup {
		t.Error("OnStartup should be true")
	}
	if cfg.SkillSync.ESCOEnabled {
		t.Error("ESCOEnabled should be false")
	}
	wantLangs := []string{"en", "de", "es"}
	if len(cfg.SkillSync.ESCOLangs) != 3 {
		t.Errorf("ESCOLangs = %v, want %v", cfg.SkillSync.ESCOLangs, wantLangs)
	}
	for i, l := range wantLangs {
		if cfg.SkillSync.ESCOLangs[i] != l {
			t.Errorf("ESCOLangs[%d] = %q, want %q", i, cfg.SkillSync.ESCOLangs[i], l)
		}
	}
	if !cfg.SkillSync.ROMEEnabled {
		t.Error("ROMEEnabled should be true")
	}
	if cfg.SkillSync.ROMEToken != "secret-token" {
		t.Errorf("ROMEToken = %q, want %q", cfg.SkillSync.ROMEToken, "secret-token")
	}
	if !cfg.SkillSync.ONETEnabled {
		t.Error("ONETEnabled should be true")
	}
	if cfg.SkillSync.ONETEmail != "me@example.com" {
		t.Errorf("ONETEmail = %q", cfg.SkillSync.ONETEmail)
	}
	if cfg.SkillSync.ONETAPIKey != "abc123" {
		t.Errorf("ONETAPIKey = %q", cfg.SkillSync.ONETAPIKey)
	}
}
