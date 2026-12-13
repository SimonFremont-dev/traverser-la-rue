# Design — Resume Generation

Input: `docs/features/resume-generation/001-spec.md` + `docs/spec.md`.

## Architecture

```
+-------------------+        +------------------------------+
|  Generate modal   |------->| POST /api/resume/generate    |
|  (web/src)        |        | POST /api/templates          |
|  preview w/ bold |<-------| GET  /api/resumes/{id}/download|
+-------------------+        +--------------+---------------+
                                            v
                              +---------------------------+
                              | internal/api/handlers.go  |
                              +--------------+------------+
                                             v
                              +---------------------------+
                              | internal/service          |
                              |  assemble resume data     |
                              |  (profile + entities +    |
                              |   matched keywords)       |
                              +------+------------+-------+
                                     v            v
                       +----------------+   +---------------------+
                       | docx renderer  |   | SQLite repository   |
                       | internal/resume|   | templates, picture, |
                       | stdlib zip/XML |   | resumes metadata    |
                       +-------+--------+   +---------------------+
                               v
                       output/ (generated .docx, volume-mounted)
```

## Data model

### SQLite (personal data — new tables/columns)

- `templates` — `id`, `name`, `format` (`docx`), `file_path`,
  `tag_count`, `created_at`
- `profiles.picture_path` — TEXT, nullable; file under `data/pictures/`
- `resumes.file_path` — TEXT, nullable; generated file under `output/`

### Filesystem (binaries, volume-mounted in docker-compose)

- `data/templates/` — uploaded `.docx` templates
- `data/pictures/` — profile picture
- `output/` — generated resumes

### PostgreSQL

Unchanged. The skills dictionary stays the only PostgreSQL data; no
personal or generated data goes there.

**SQLite vs PostgreSQL rule**: personal, single-user, small, local → SQLite;
shared reference data synced from external APIs (ESCO/O*NET/ROME) →
PostgreSQL; binaries → filesystem with paths in SQLite.

## API contract

Conventions: JSON, `snake_case`, plain-text error bodies, `204` on delete,
multipart only for uploads.

| Method | Path                         | Request                                            | Response                     |
| ------ | ---------------------------- | -------------------------------------------------- | ---------------------------- |
| GET    | `/api/templates`             | —                                                  | `{ templates: Template[] }`  |
| POST   | `/api/templates`             | multipart: `file` (.docx), `name`                  | `Template` (201)             |
| DELETE | `/api/templates/{id}`        | —                                                  | 204                          |
| GET    | `/api/profile/picture`       | —                                                  | image bytes                  |
| POST   | `/api/profile/picture`       | multipart: `picture` (image, ≤5 MB)                | `{ url }` (201)              |
| POST   | `/api/resume/generate`       | `{ profile_id, template_id?, keywords?, format? }` | `.docx`/`html` file download |
| GET    | `/api/resumes`               | —                                                  | `Resume[]`                   |
| GET    | `/api/resumes/{id}/download` | —                                                  | file bytes                   |

`Template`: `{ id, name, format, filename, tag_count, created_at }`.
`Resume` (existing model, extended use): `{ id, profile_id, job_offer_id?, content, format, filename, created_at }`.

## Placeholder grammar

Tags in the template's text boxes: `{{name}}`, `{{family_name}}`,
`{{email}}`, `{{phone}}`, `{{picture}}`, `{{experience}}`, `{{education}}`,
`{{projects}}`, `{{skills}}`. Unknown tags are left untouched.

## .docx rendering (license-free)

A `.docx` is a zip of OOXML parts. The renderer:

1. Opens the template with `archive/zip`, parses `word/document.xml`.
2. Replaces `{{tag}}` occurrences in text runs with the assembled data.
3. For `{{skills}}` and per-entity skill lists, splits the text into runs:
   skills matching the offer keywords get a `<w:b/>` bold run and are sorted
   first; the rest stay regular.
4. `{{picture}}` is replaced by an inline image (`word/media/` +
   `a:blip` reference) when a picture is set.
5. Writes the new zip to `output/` and streams it as an attachment.

No third-party Office library (unioffice is AGPL/commercial — excluded per
the license constraint). HTML export is a `text/html/template` fallback.

## Validation & limits

- Uploads: `.docx` only for templates (magic-bytes `PK\x03\x04` + extension),
  images only for the picture (MIME sniff via `http.DetectContentType`),
  10 MB cap on templates, 5 MB on pictures.
- Path safety: generated filenames are sanitized (`[a-zA-Z0-9-_]`), no
  user-supplied path components.
