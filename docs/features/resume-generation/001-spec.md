# Feature Spec — Resume Generation

Derived from `000-prompt.md`. References the global project spec
(`docs/spec.md`) for language, framework, database and git settings.

## Goal

Let the user generate a resume document (Word `.docx`, plus an HTML fallback)
from a selectable template, filling tagged placeholders with the profile data
and highlighting the skills that match the current job offer.

## User stories

1. As a user, I can upload a `.docx` template containing `{{placeholder}}`
   tags and list/delete my templates.
2. As a user, I can upload a profile picture (JPEG/PNG) that is embedded in
   the generated resume.
3. As a user, I click **Generate** (replacing the old Export button), pick a
   template in a modal, and download a filled `.docx` (or HTML) resume.
4. As a user, the skills in the resume that also appear in the job offer
   are rendered **bold and first** in each skill list.
5. As a user, I can re-download a previously generated resume.

## Acceptance criteria

- `GET /api/templates` lists uploaded templates; `POST /api/templates`
  (multipart) uploads a `.docx`; `DELETE /api/templates/{id}` removes one.
- `POST /api/profile/picture` (multipart, image only, size-limited) stores
  the picture; `GET /api/profile/picture` serves it.
- `POST /api/resume/generate` with `{profile_id, template_id, keywords?}`
  returns a `.docx` file download (`Content-Disposition: attachment`)
  with placeholders replaced and offer-matching skills bold.
- `GET /api/resumes` and `GET /api/resumes/{id}/download` expose past
  generations.
- The frontend shows a Generate modal with template choice and a preview in
  which matched skills are bold.
- No AGPL/commercial-licensed dependency is introduced: `.docx` rendering
  uses the Go standard library (`archive/zip` + `text/template` over the
  WordprocessingML XML).

## Technical requirements

- Placeholder grammar: `{{name}}`, `{{family_name}}`, `{{email}}`,
  `{{phone}}`, `{{picture}}`, `{{experience}}`, `{{education}}`,
  `{{projects}}`, `{{skills}}` — unknown tags are left as-is.
- Generated binaries (templates, pictures, generated resumes) live on the
  filesystem (`data/` and `output/`, already volume-mounted in
  docker-compose); only metadata goes in SQLite.
- SQLite gains: `templates` table, `profiles.picture_path`,
  `resumes.file_path` (see `002-design.md`).
- All new endpoints follow the existing conventions: JSON, `snake_case`,
  plain-text error bodies, `204` for deletes.

## Non-goals

- Google Docs API filling (requires a GCP project + OAuth2 consent flow);
  HTML export covers the need until credentials are provisioned.
- PDF export.
- Multi-user / authentication.
- Editing templates inside the app (templates are authored in Word).
