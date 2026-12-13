# Task 005 — Generate modal, template picker, picture upload UI

sequential: after 004 (needs api client)
parallel: with 006 (disjoint concerns: components vs e2e)

- Replace the Export button with a Generate button opening a modal:
  template list + upload, format choice (docx/html), preview with
  offer-matching skills bold
- Picture upload control in the main panel (uses /api/profile/picture)
- web/src/components/GenerateModal.tsx + tests (vitest/react-testing-library)
- App.tsx wiring: onGenerate -> api.generateResume -> download blob
- TDD: component tests first
