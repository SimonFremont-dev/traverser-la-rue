# Skill dictionary sync

The skill dictionary (PostgreSQL `skill`/`source`/`type` tables) is nearly
empty — only ~40 hardcoded tech skills are seeded in migration
`20261011_000002_insert_sample_data.sql`. There is no soft-skills coverage at
all.

Connect to official professional skill taxonomies at project startup and
populate the dictionary automatically:

- **ESCO** (European Commission) — REST API + CSV download, multilingual,
  includes transversal/soft skills. Already a `source` row in the DB.
- **ROME 4.0** (France Travail) — API on data.gouv.fr, explicit
  savoir-être (soft) / savoir-faire (hard) split. Best for French content.
- **O\*NET** (US DoL) — Web Services API v2.0 (requires free API key).
  Already a `source` row in the DB.

The sync must be:

- Idempotent (`ON CONFLICT DO NOTHING` already exists in `BulkInsertSkills`)
- Configurable via env vars (following the existing `SQL_DSN` pattern)
- Skippable when no SQL database is configured (SQLite-only mode)
- Manually triggerable via a CLI command and a Makefile target
