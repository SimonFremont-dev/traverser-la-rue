# Design — 3-Panels Frontend

## Architecture

```
+-----------------+  +--------------------------+  +-----------------+
|  JobOfferPanel  |  |        MainPanel         |  |   SkillPanel    |
|   (left, 300px) |  |   (center, flex-1,       |  |  (right, 340px, |
|                 |  |    always visible)       |  |   on selection) |
+--------+--------+  +------------+-------------+  +--------+--------+
         |                        |                         |
         +------------------------+-------------------------+
                                  v
                         GET/POST /api/* (Go backend)
                    +-----------+-----------+
                    v                       v
              SQLite (personal          PostgreSQL (skills
              data: profiles,           dictionary: skills,
              experiences, education,    sources, types)
              projects, custom skills)
```

## Data model

### SQLite (personal data)

- `profiles` — id, name, email
- `experiences` — id, profile_id, company, position, start_date, end_date, current, description
- `education` — id, profile_id, institution, degree, field_of_study, start_date, end_date
- `projects` — id, profile_id, name, description, start_date, end_date
- `custom_skills` — id, profile_id, name, category, proficiency, years_experience
- `entity_skills` — entity_type (experience|education|project), entity_id, skill_id, skill_source (db|custom), skill_name

### PostgreSQL (skills dictionary)

- `skills`, `sources`, `types` — existing schema, read-only for this feature

## API contract

### Profile

- `GET /api/profiles` -> `Profile[]`
- `POST /api/profiles` `{name, email}` -> `Profile`
- `GET /api/profiles/{id}` -> full nested `Profile`
- `PUT /api/profiles/{id}` `{name, email}` -> `Profile`

### Entity CRUD (experiences / education / projects)

- `POST /api/profiles/{id}/{entity}` -> entity
- `PUT /api/profiles/{id}/{entity}/{itemId}` -> entity
- `DELETE /api/profiles/{id}/{entity}/{itemId}` -> 204

### Skill linking

- `POST /api/profiles/{id}/{entity}/{itemId}/skills` `{skill_id, source}` -> `SkillRef`
- `DELETE /api/profiles/{id}/{entity}/{itemId}/skills/{skillId}?source=` -> 204

### Custom skills (SQLite)

- `GET/POST /api/profiles/{id}/custom-skills`
- `DELETE /api/profiles/{id}/custom-skills/{skillId}`

### Skills dictionary (PostgreSQL)

- `GET /api/skills` -> `{skills: DbSkill[], count}`
- `GET /api/skills/search?q=` -> filtered list

### Job offer & matching

- `POST /api/extract-keywords` `{text}` -> `{keywords}`
- `GET /api/fetch-url?url=` -> `{content}`
- `POST /api/match` `{profile_id, keywords}` -> `MatchResponse` (includes `common_skills`)

### Export

- `POST /api/export` `{profile_id, selected_experience_ids, selected_education_ids, selected_project_ids, keywords?}` -> `{content}` ordered by experience -> education -> projects

## Frontend components

- `App.tsx` — CSS-grid 3-column layout, state orchestration
- `MainPanel.tsx` — profile + item cards (select/edit/delete/add), save, export, checkboxes, skill highlighting
- `SkillPanel.tsx` — searchable DB skills, custom skill creation, link/unlink
- `JobOfferPanel.tsx` — URL/paste input, load, match, keyword tags
