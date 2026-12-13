# Task 006 — End-to-end test of the generate flow

sequential: after 002 + 005 (needs backend endpoints and UI)

- Playwright spec web/e2e/resume-generation.spec.ts: upload template, upload
  picture, open Generate modal, generate .docx, assert download event and
  content-type
- Run via playwright (web/), update snapshots if needed
