# Feature Spec — Skill Dictionary Sync

Derived from `000-prompt.md`. References `docs/001-project-spec.md`.

## Goal

Populate the PostgreSQL skills dictionary (`skill`/`source`/`type` tables)
from official professional skill taxonomies at project startup, so the
dictionary contains both hard skills (technical) and soft skills
(transversal/competences) instead of the current ~40 hardcoded entries.

## User stories

1. **As a developer starting the project**, when PostgreSQL is configured and
   `SKILL_SYNC_ON_STARTUP=true`, the backend fetches skills from enabled
   official sources (ESCO, ROME 4.0, O*NET) after migrations run and inserts
   them into the dictionary. On subsequent starts, already-synced sources are
   skipped (idempotent).
2. **As a developer**, I can run `make skill-sync` (or
   `go run ./cmd/skill-sync`) to manually trigger a sync without restarting
   the server.
3. **As a developer running SQLite-only mode** (no `SQL_DSN`), the sync is
   silently skipped — the app works as before.
4. **As a user of the frontend**, the skill panel search now returns soft
   skills (communication, teamwork, problem-solving...) alongside hard skills,
   because they are in the dictionary.

## Sources

| Source      | Type                    | Auth                       | Language        | Soft skills                    | Priority |
| ----------- | ----------------------- | -------------------------- | --------------- | ------------------------------ | -------- |
| ESCO v1.2.x | REST API + CSV          | None for CSV; API optional | en, fr, 26 more | Yes (transversal pillar)       | 1        |
| ROME 4.0    | REST API (data.gouv.fr) | Free token                 | fr              | Yes (savoir-être)              | 2        |
| O*NET 29.x  | Web Services API v2.0   | Free API key (email+key)   | en              | Yes (abilities, social skills) | 3        |

## Configuration (env vars, following existing `SQL_DSN` pattern)

```
SKILL_SYNC_ON_STARTUP=false     # default false; set true to sync on boot
SKILL_SYNC_ESCO_ENABLED=true    # default true
SKILL_SYNC_ESCO_LANG=en,fr     # comma-separated languages
SKILL_SYNC_ROME_ENABLED=false   # default false (needs token)
ROME_API_TOKEN=                 # France Travail API token
SKILL_SYNC_ONET_ENABLED=false   # default false (needs API key)
ONET_API_EMAIL=                 # O*NET API email
ONET_API_KEY=                   # O*NET API key
```

## Acceptance criteria

- [ ] After `make run` with `SKILL_SYNC_ON_STARTUP=true` and PostgreSQL up,
      `SELECT COUNT(*) FROM skill WHERE source_id = (SELECT id FROM source WHERE name='ESCO')`
      returns > 1000 (ESCO has ~13,000 skills across all pillars; a filtered
      subset is acceptable).
- [ ] Soft skills appear: `SELECT COUNT(*) FROM skill s JOIN type t ON s.type_id=t.id WHERE t.name IN ('Soft Skill','Transversal Skill')` returns > 50.
- [ ] Re-running the server does not duplicate skills (idempotent).
- [ ] `make skill-sync` prints a summary (source, count inserted, duration).
- [ ] With no `SQL_DSN`, startup logs "skill sync skipped (no SQL database)".
- [ ] All existing tests pass; new tests cover providers and sync service.

## Non-goals

- No real-time sync / webhook from upstream sources.
- No UI for managing sources (config via env only in this iteration).
- No deletion of stale skills (only inserts / upserts).
- EntreComp/LifeComp are PDF-only (no API) — out of scope for automated sync.
