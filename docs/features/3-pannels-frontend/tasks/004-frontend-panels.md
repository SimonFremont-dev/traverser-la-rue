# Task 004 — Frontend 3-panel components

sequential: after 003
parallel: MainPanel, SkillPanel, JobOfferPanel are independent component files

- App.tsx: CSS-grid 3-column layout (JobOfferPanel | MainPanel | SkillPanel)
- MainPanel.tsx: profile inputs, item cards (select/edit/delete/add), save, export with checkboxes, skill highlighting
- SkillPanel.tsx: searchable DB skills, custom skill creation, link/unlink
- JobOfferPanel.tsx: URL/paste input, load, match, keyword tags
- styles.css: layout grid + panel/item/skill-tag styles
- TDD: component tests first (vitest + @testing-library/react)
