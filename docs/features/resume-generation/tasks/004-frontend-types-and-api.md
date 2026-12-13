# Task 004 — Frontend types and API client for resume generation

sequential: after 002 (needs the API contract settled)
parallel: with 005 (disjoint files: types.ts/api.ts vs components)

- web/src/types.ts: Template, Resume, extended Profile (picture url), GenerateResumeRequest
- web/src/api.ts: listTemplates/uploadTemplate (FormData)/deleteTemplate,
  uploadProfilePicture (FormData)/profilePictureUrl, generateResume (blob download),
  listResumes/downloadResume
- TDD: api.test.ts first
