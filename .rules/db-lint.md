# db-lint gate — SQL migrations

Quality gate for database schema changes (Atlas):

- Run `make db-lint` (`atlas migrate lint --env dev`) before merging a
  migration — it replays the migration history on the dev database.
- Never edit or delete an already-applied/merged migration — add a new one.
- `atlas.sum` (integrity hash of the migration history) must always be
  committed.

See the `sql-migrations` skill for the day-to-day workflow
(`make db-new` / `db-apply` / `db-status`).
