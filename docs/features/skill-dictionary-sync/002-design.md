# Design — Skill Dictionary Sync

## Architecture

```
cmd/traverser-la-rue/main.go ── after RunMigrations ──► SkillSyncService.SyncAll()
                                                              │
                              ┌───────────────────────────────┼───────────────────────────────┐
                              ▼                               ▼                               ▼
                        ESCOProvider                    ROMEProvider                   ONETProvider
                        (HTTP, paginated)               (HTTP, data.gouv.fr)           (HTTP, API key)
                              │                               │                               │
                              └───────────────────────────────┴───────────────────────────────┘
                                                              │
                                                              ▼
                                              SkillSQLRepository.BulkInsertSkills()
                                              (ON CONFLICT DO NOTHING → idempotent)
                                                              │
                                                              ▼
                                              UPDATE source SET last_synced_at, version

cmd/skill-sync/main.go ──► same SkillSyncService (manual trigger)
```

## Provider interface

```go
// internal/sync/provider.go
package sync

type SkillEntry struct {
    Name        string
    ExternalID  string
    Description string
    TypeName    string // mapped to `type` table (e.g. "Soft Skill", "Programming Language")
}

type Provider interface {
    Name() string                       // matches `source.name` in DB
    Version() string                    // upstream version (e.g. "v1.2.1")
    Fetch(ctx context.Context) ([]SkillEntry, error)
}
```

Each provider handles its own HTTP, pagination, parsing, and type mapping.

## New package: `internal/sync/`

```
internal/sync/
├── provider.go          # Provider interface + SkillEntry
├── esco.go              # ESCOProvider — ESCO REST API / CSV fallback
├── rome.go              # ROMEProvider — data.gouv.fr ROME 4.0 API
├── onet.go              # ONETProvider — O*NET Web Services v2.0
├── service.go           # SkillSyncService — orchestrates providers → BulkInsertSkills
├── service_test.go
├── esco_test.go
├── rome_test.go
└── onet_test.go
```

## Database changes (new migration)

```sql
-- 20261012_000001_skill_sync_metadata.sql
ALTER TABLE source ADD COLUMN IF NOT EXISTS last_synced_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE source ADD COLUMN IF NOT EXISTS upstream_version VARCHAR(50);

-- New types for soft skills
INSERT INTO type (name, description) VALUES
    ('Soft Skill', 'Transversal / soft skills (communication, teamwork, ...)'),
    ('Transversal Skill', 'ESCO transversal skills and competences'),
    ('Competence', 'ROME savoir-être and EU competence frameworks')
ON CONFLICT (name) DO NOTHING;
```

## Config (internal/config/config.go)

Extend `Config` struct and `LoadFromEnv()`:

```go
type SkillSyncConfig struct {
    OnStartup      bool
    ESCOEnabled    bool
    ESCOLangs      []string
    ROMEEnabled    bool
    ROMEToken      string
    ONETEnabled    bool
    ONETEmail      string
    ONETAPIKey     string
}
```

## Startup wiring (cmd/traverser-la-rue/main.go)

After `sqlRepo.RunMigrations("migrations")` succeeds:

```go
if cfg.SkillSync.OnStartup {
    syncSvc := sync.NewSkillSyncService(sqlRepo.SkillRepo(), cfg.SkillSync)
    if err := syncSvc.SyncAll(context.Background()); err != nil {
        log.Printf("Warning: skill sync failed: %v", err)
    }
}
```

If `sqlRepo == nil` (no SQL_DSN), skip with log message.

## CLI command (cmd/skill-sync/main.go)

```
go run ./cmd/skill-sync [--source=esco,rome] [--force]
```

- Loads config from env (same as main server)
- Connects to PostgreSQL via SQL_DSN
- Runs SyncAll (or a single source if --source given)
- Prints summary table: source | version | fetched | inserted | duration
- `--force` re-syncs even if `last_synced_at` is recent

## Makefile target

```make
skill-sync:
	go run ./cmd/skill-sync
```

## ESCO provider details

- Base URL: `https://esco.ec.europa.eu/ws/resource/concept` (or local ESCO API)
- Paginate: `?isInScheme=http://data.europa.eu/esco/concept-scheme/skills&language=en&offset=0&limit=100`
- Parse JSON response, extract `prefLabel`, `definition`, `uri` (as external_id)
- Map ESCO concept type → our `type` table:
  - `transversalSkill` → `Transversal Skill`
  - `skill` → existing types or `Other`
  - `knowledge` → existing types or `Other`
- Languages: loop over `SKILL_SYNC_ESCO_LANG` (default `en,fr`)
- Rate limiting: 100ms delay between pages, context-aware cancellation

## ROME 4.0 provider details

- Base URL: `https://api.francetravail.io/partenaire/rome4.0/v1/referentiel/`
- Endpoints: `/competences` (savoir-faire + savoir-être)
- Auth: `Authorization: Bearer <ROME_API_TOKEN>`
- Map: `savoir-être` → `Soft Skill`, `savoir-faire` → existing types or `Other`

## O*NET provider details

- Base URL: `https://services.onetcenter.org/ws/v2.0/`
- Needs `ONET_API_EMAIL` + `ONET_API_KEY` query params
- Endpoint: `/online/occupation/{onet_soc}/details` for skills, or bulk `/ws/v2.0/meta/` + `/ws/v2.0/skills/`
- Map: Skills → existing types, Abilities → `Soft Skill`

## Error handling

- Provider fetch errors are logged but don't stop other providers
- Partial sync is OK — each provider commits independently
- Network timeout: 30s per request, 5min total per provider
- Context cancellation on server shutdown

## Testing strategy (TDD)

- Provider tests use `httptest.Server` with fixture JSON responses
- SyncService tests use a mock Provider + in-memory or test PostgreSQL
- Integration test: spin up test PostgreSQL via docker-compose, run sync, assert counts
