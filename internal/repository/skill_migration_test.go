package repository

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// TestSkillSyncMigration_Exists verifies the sync metadata migration file exists
// and contains the expected DDL statements.
func TestSkillSyncMigration_Exists(t *testing.T) {
	path := filepath.Join("..", "..", "migrations", "20261012_000001_skill_sync_metadata.sql")
	content, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("migration file not found: %v", err)
	}

	sql := string(content)

	checks := []string{
		"ALTER TABLE source ADD COLUMN IF NOT EXISTS last_synced_at",
		"ALTER TABLE source ADD COLUMN IF NOT EXISTS upstream_version",
		"'Soft Skill'",
		"'Transversal Skill'",
		"'Competence'",
		"ON CONFLICT (name) DO NOTHING",
	}
	for _, check := range checks {
		if !strings.Contains(sql, check) {
			t.Errorf("migration missing expected content: %q", check)
		}
	}
}

// TestSkillSyncMigration_Idempotent verifies the migration uses IF NOT EXISTS
// and ON CONFLICT so it can be applied multiple times safely.
func TestSkillSyncMigration_Idempotent(t *testing.T) {
	path := filepath.Join("..", "..", "migrations", "20261012_000001_skill_sync_metadata.sql")
	content, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("migration file not found: %v", err)
	}

	sql := string(content)
	if !strings.Contains(sql, "IF NOT EXISTS") {
		t.Error("migration should use IF NOT EXISTS for idempotency")
	}
	if !strings.Contains(sql, "ON CONFLICT (name) DO NOTHING") {
		t.Error("migration should use ON CONFLICT DO NOTHING for idempotent type inserts")
	}
}
