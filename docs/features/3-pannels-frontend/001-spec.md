# Feature Spec — 3-Panels Frontend

Derived from `000-prompt.md`.

## Goal

Rework the existing frontend into a modern React 3-panel layout and define
the basic workflow of the app.

## User information model

- **Names** — profile name + email
- **Experience** — list of professional experiences, each with: start/end
  dates, company, position, description, and a list of linked **skills**
- **Personal projects** — list with: start/end dates, description, and a list
  of linked **skills**
- **Education** — list with: school, diploma/certification, dates, and a list
  of linked **skills**

## Panel 1 — Main panel (center, always visible)

- Create/update profile information (name, experiences, education, projects)
- Selecting an experience/education/project opens the skill panel on the right
- Save button at the bottom persists all information
- When a job offer is loaded and matched: common skills are highlighted and
  checkboxes appear next to each item to toggle inclusion in the export
- Export button at the bottom produces the final resume data, ordered by
  experience, education, and projects in separate sections

## Panel 2 — Skill panel (right)

- Opens when an experience, project, or education item is selected
- Lists skills from the PostgreSQL skills dictionary (searchable)
- Allows creating custom skills stored in the user's SQLite database
- Links/unlinks skills to the selected item

## Panel 3 — Job offer panel (left)

- Load a job offer via URL or pasted text
- Match button compares profile skills against the job offer keywords
- Shows matched/unmatched keywords

## Non-goals

- No PDF/DOCX export (JSON export only in this iteration)
- No authentication/multi-user support
