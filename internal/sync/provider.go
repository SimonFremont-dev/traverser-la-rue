// Package sync provides providers and orchestration for importing skills
// from official taxonomies (ESCO, ROME 4.0, O*NET) into the PostgreSQL
// skills dictionary.
package sync

import (
	"context"
	"time"
)

// SkillEntry represents a single skill fetched from an upstream provider.
// TypeName is the name in the local `type` table (e.g. "Soft Skill",
// "Programming Language"); the sync service resolves it to a type ID.
type SkillEntry struct {
	Name        string
	ExternalID  string
	Description string
	TypeName    string
}

// Provider fetches skills from an official taxonomy source.
// Implementations must be safe for concurrent use only if documented;
// the sync service calls providers sequentially.
type Provider interface {
	// Name returns the source name matching the `source` table
	// (e.g. "ESCO", "ROME", "O*NET").
	Name() string

	// Version returns the upstream version string (e.g. "v1.2.1").
	Version() string

	// Fetch retrieves all skill entries from the upstream source.
	// The context allows cancellation on server shutdown.
	Fetch(ctx context.Context) ([]SkillEntry, error)
}

// typeOther is the fallback type name for skills that don't map to a
// specific category (ESCO skill/knowledge, ROME savoir-faire, O*NET skills).
const typeOther = "Other"

// defaultHTTPTimeout is the default HTTP client timeout for provider requests.
const defaultHTTPTimeout = 30 * time.Second

// SyncResult reports the outcome of syncing one provider.
type SyncResult struct {
	Source   string
	Version  string
	Fetched  int
	Inserted int
	Skipped  bool // true when the source was already synced recently
	Duration time.Duration
	Error    error
}
