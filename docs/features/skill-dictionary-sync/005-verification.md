# Verification — Skill Dictionary Sync

## Test results

```
go test ./... — ALL PASS
  internal/api       ok
  internal/config    ok  (2 new skill-sync tests)
  internal/repository ok (2 new migration tests)
  internal/service   ok
  internal/sync      ok  (23 new tests: providers + service + interface)
```

## Build

```
go build ./... — OK
go vet ./...   — OK
gofmt -l       — clean after formatting
```

## Manual verification (requires PostgreSQL)

```bash
# 1. Start with sync enabled
docker compose up -d postgres
SKILL_SYNC_ON_STARTUP=true make run
# Expected log: "skill sync: ESCO v1.2.1 — fetched N, inserted M"

# 2. Check dictionary populated
psql "$SQL_DSN" -c "SELECT s.name, COUNT(*) FROM skill sk JOIN source s ON sk.source_id=s.id GROUP BY s.name;"
# Expected: ESCO with >1000 rows

# 3. Check soft skills present
psql "$SQL_DSN" -c "SELECT COUNT(*) FROM skill sk JOIN type t ON sk.type_id=t.id WHERE t.name IN ('Soft Skill','Transversal Skill');"
# Expected: >50

# 4. Manual sync
make skill-sync
# Expected: summary table with SOURCE | VERSION | FETCHED | INSERTED | DURATION | STATUS

# 5. Idempotency — run again
make skill-sync
# Expected: ESCO SKIPPED (already synced recently)

# 6. Force re-sync
make skill-sync -- --force
# Expected: ESCO OK (re-fetched)
```

## Not verified in this environment

- Live ESCO/ROME/O*NET API calls (no network access in sandbox, no API tokens)
- PostgreSQL integration (no database running in sandbox)
