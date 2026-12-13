# Task 003 — License-free .docx renderer (internal/resume)

parallel: with 001 and 002 (own package internal/resume, stdlib only)

- Render(templatePath string, data ResumeData, out io.Writer) error
- Open template with archive/zip, parse word/document.xml
- Replace {{name}}, {{family_name}}, {{email}}, {{phone}}, {{experience}},
  {{education}}, {{projects}}, {{skills}}; unknown tags left as-is
- Skill lists: offer-matching skills sorted first and emitted as bold runs
  (<w:b/> in WordprocessingML); others regular
- {{picture}}: embed inline image (word/media/ + a:blip) when set
- HTML fallback via text/html/template (format="html")
- No third-party Office library (license constraint)
- TDD: renderer tests first with a fixture .docx built in-test via archive/zip
