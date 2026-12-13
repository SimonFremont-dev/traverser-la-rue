# Task 007 — Config: SkillSyncConfig in config package

sequential: after 001 (needs to know env var names); parallel with 006 (disjoint files: internal/config vs internal/sync)

- Extend `internal/config/config.go`:
  - Add `SkillSyncConfig` struct: OnStartup, ESCOEnabled, ESCOLangs, ROMEEnabled, ROMEToken, ONETEnabled, ONETEmail, ONETAPIKey
  - Add `SkillSync SkillSyncConfig` field to `Config`
  - Parse env vars in `LoadFromEnv()`: SKILL_SYNC_ON_STARTUP, SKILL_SYNC_ESCO_ENABLED, SKILL_SYNC_ESCO_LANG, SKILL_SYNC_ROME_ENABLED, ROME_API_TOKEN, SKILL_SYNC_ONET_ENABLED, ONET_API_EMAIL, ONET_API_KEY
  - Sensible defaults: ESCO enabled, langs=[en,fr], others disabled
- Update `.env.example` with commented skill-sync vars
- TDD: config parsing tests
