// Package resume renders resumes from uploaded .docx templates (stdlib only,
// no third-party Office library) plus an HTML fallback.
package resume

import (
	"archive/zip"
	"bytes"
	_ "embed" // for go:embed
	"encoding/xml"
	"errors"
	"fmt"
	"html/template"
	"io"
	"regexp"
	"sort"
	"strings"
)

// Skill is a skill name with whether it matched the job offer.
type Skill struct {
	Name    string
	Matched bool
}

// Section is one experience, education or project entry.
type Section struct {
	Title       string
	Subtitle    string
	Dates       string
	Description string
	Skills      []Skill
}

// Data is the resume content substituted into template placeholders.
type Data struct {
	Name       string
	FamilyName string
	Email      string
	Phone      string
	Skills     []Skill
	Experience []Section
	Education  []Section
	Projects   []Section
	// Picture is the raw image bytes; empty means no picture.
	Picture    []byte
	PictureExt string // png, jpeg, ...
}

// errNoDocument is returned when a .docx has no word/document.xml part.
var errNoDocument = errors.New("template has no word/document.xml")

var tagRe = regexp.MustCompile(`\{\{[a-z_]+\}\}`)

// runRe matches a single <w:r> run (runs never nest).
var runRe = regexp.MustCompile(`(?s)<w:r\b[^>]*>.*?</w:r>`)

// paraRe matches a single <w:p> paragraph (paragraphs never nest).
var paraRe = regexp.MustCompile(`(?s)<w:p\b[^>]*>.*?</w:p>`)

// textRe matches the text content of a run.
var textRe = regexp.MustCompile(`(?s)<w:t[^>]*>([^<]*)</w:t>`)

// CountTags returns the number of distinct placeholder tags in a document.xml.
func CountTags(documentXML string) int {
	seen := make(map[string]bool)
	for _, match := range tagRe.FindAllString(documentXML, -1) {
		seen[match] = true
	}

	return len(seen)
}

// RenderDocx reads the .docx template at templatePath, replaces placeholders
// with data and writes the resulting .docx to out.
func RenderDocx(templatePath string, data Data, out io.Writer) error {
	parts, err := readDocxParts(templatePath)
	if err != nil {
		return err
	}

	doc, ok := parts["word/document.xml"]
	if !ok {
		return errNoDocument
	}

	body := string(doc)
	body = replaceScalarTags(body, data)
	body = replaceStructuralTags(body, data)

	if len(data.Picture) > 0 && data.PictureExt != "" {
		body = replaceRun(body, "{{picture}}", pictureRun(data.PictureExt))
		parts["word/media/picture."+data.PictureExt] = data.Picture
		parts["word/_rels/document.xml.rels"] = addImageRelationship(parts["word/_rels/document.xml.rels"], data.PictureExt)
		parts["[Content_Types].xml"] = addImageContentType(parts["[Content_Types].xml"], data.PictureExt)
	}
	// Without a picture the {{picture}} tag is left as-is.

	parts["word/document.xml"] = []byte(body)

	return writeDocxParts(out, parts)
}

// readDocxParts reads all entries of a .docx file into memory.
func readDocxParts(templatePath string) (map[string][]byte, error) {
	zipReader, err := zip.OpenReader(templatePath)
	if err != nil {
		return nil, fmt.Errorf("failed to open template: %w", err)
	}

	defer func() { _ = zipReader.Close() }()

	parts := make(map[string][]byte)

	for _, file := range zipReader.File {
		readCloser, err := file.Open()
		if err != nil {
			return nil, fmt.Errorf("failed to read %s: %w", file.Name, err)
		}

		content, readErr := io.ReadAll(readCloser)
		_ = readCloser.Close()

		if readErr != nil {
			return nil, fmt.Errorf("failed to read %s: %w", file.Name, readErr)
		}

		parts[file.Name] = content
	}

	return parts, nil
}

// writeDocxParts writes all parts as a .docx zip to out.
func writeDocxParts(out io.Writer, parts map[string][]byte) error {
	zipWriter := zip.NewWriter(out)

	for name, content := range parts {
		entry, err := zipWriter.Create(name)
		if err != nil {
			return fmt.Errorf("failed to create %s: %w", name, err)
		}

		_, writeErr := entry.Write(content)
		if writeErr != nil {
			return fmt.Errorf("failed to write %s: %w", name, writeErr)
		}
	}

	closeErr := zipWriter.Close()
	if closeErr != nil {
		return fmt.Errorf("failed to close zip: %w", closeErr)
	}

	return nil
}

// replaceScalarTags replaces simple text placeholders (XML-escaped).
func replaceScalarTags(body string, data Data) string {
	body = strings.ReplaceAll(body, "{{name}}", escapeXML(data.Name))
	body = strings.ReplaceAll(body, "{{family_name}}", escapeXML(data.FamilyName))
	body = strings.ReplaceAll(body, "{{email}}", escapeXML(data.Email))
	body = strings.ReplaceAll(body, "{{phone}}", escapeXML(data.Phone))

	return body
}

// replaceStructuralTags replaces the placeholder tags with generated XML.
// Skills are inline (runs inside the existing paragraph); experience,
// education and projects are block-level (full paragraphs), so they replace
// the entire enclosing <w:p> to avoid invalid <w:p> inside <w:p> nesting.
func replaceStructuralTags(body string, data Data) string {
	body = replaceRun(body, "{{skills}}", skillsRuns(data.Skills))
	body = replaceParagraph(body, "{{experience}}", sectionsXML(data.Experience))
	body = replaceParagraph(body, "{{education}}", sectionsXML(data.Education))
	body = replaceParagraph(body, "{{projects}}", sectionsXML(data.Projects))

	return body
}

// replaceParagraph finds the first <w:p> paragraph containing tag and replaces
// the entire paragraph with replacement XML. If no paragraph contains the
// tag, the document is returned unchanged.
func replaceParagraph(doc, tag, replacement string) string {
	loc := paraRe.FindStringIndex(doc)

	for loc != nil {
		para := doc[loc[0]:loc[1]]
		if strings.Contains(para, tag) {
			return doc[:loc[0]] + replacement + doc[loc[1]:]
		}

		next := paraRe.FindStringIndex(doc[loc[1]:])
		if next == nil {
			return doc
		}

		loc = []int{loc[1] + next[0], loc[1] + next[1]}
	}

	return doc
}

// replaceRun replaces the first run containing tag with replacement XML. Any
// other text in the same run is kept ahead of the replacement, so a run holding
// several tags (e.g. "{{name}} {{skills}}") keeps its remaining content.
// If no run contains the tag, the document is returned unchanged.
func replaceRun(doc, tag, replacement string) string {
	loc := runRe.FindStringIndex(doc)

	for loc != nil {
		run := doc[loc[0]:loc[1]]

		if strings.Contains(run, tag) {
			kept := strings.Replace(run, tag, "", 1)
			if runHasText(kept) {
				replacement = kept + replacement
			}

			return doc[:loc[0]] + replacement + doc[loc[1]:]
		}

		next := runRe.FindStringIndex(doc[loc[1]:])
		if next == nil {
			return doc
		}

		loc = []int{loc[1] + next[0], loc[1] + next[1]}
	}

	return doc
}

// runHasText reports whether a run still contains visible text.
func runHasText(run string) bool {
	for _, match := range textRe.FindAllStringSubmatch(run, -1) {
		if strings.TrimSpace(match[1]) != "" {
			return true
		}
	}

	return false
}

// skillsRuns renders a comma-separated skill list as runs; matched skills are
// bold and sorted first.
func skillsRuns(skills []Skill) string {
	ordered := make([]Skill, len(skills))
	copy(ordered, skills)
	sort.SliceStable(ordered, func(i, j int) bool { return ordered[i].Matched && !ordered[j].Matched })

	var builder strings.Builder

	for i, skill := range ordered {
		if i > 0 {
			builder.WriteString(textRun(", "))
		}

		if skill.Matched {
			builder.WriteString(boldRun(skill.Name))
		} else {
			builder.WriteString(textRun(skill.Name))
		}
	}

	return builder.String()
}

func textRun(text string) string {
	return `<w:r><w:t xml:space="preserve">` + escapeXML(text) + `</w:t></w:r>`
}

func boldRun(text string) string {
	return `<w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">` + escapeXML(text) + `</w:t></w:r>`
}

// sectionsXML renders sections as paragraphs; each section's skills use the
// bold-matched-first runs.
func sectionsXML(sections []Section) string {
	var builder strings.Builder

	for _, section := range sections {
		headline := section.Title
		if section.Subtitle != "" {
			headline += " — " + section.Subtitle
		}

		if headline != "" {
			builder.WriteString("<w:p>" + boldRun(headline) + "</w:p>")
		}

		if section.Dates != "" {
			builder.WriteString("<w:p>" + textRun(section.Dates) + "</w:p>")
		}

		if section.Description != "" {
			builder.WriteString("<w:p>" + textRun(section.Description) + "</w:p>")
		}

		if len(section.Skills) > 0 {
			builder.WriteString("<w:p>" + skillsRuns(section.Skills) + "</w:p>")
		}
	}

	return builder.String()
}

// pictureRun renders an inline image run referencing the embedded media part.
func pictureRun(ext string) string {
	return `<w:r><w:drawing>` +
		`<wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"` +
		` distT="0" distB="0" distL="0" distR="0">` +
		`<wp:extent cx="1800000" cy="1800000"/>` +
		`<wp:effectExtent l="0" t="0" r="0" b="0"/>` +
		`<wp:docPr id="1001" name="Picture"/>` +
		`<wp:cNvGraphicFramePr/>` +
		`<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">` +
		`<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
		`<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
		`<pic:nvPicPr><pic:cNvPr id="1001" name="picture.` + ext + `"/><pic:cNvPicPr/></pic:nvPicPr>` +
		`<pic:blipFill>` +
		`<a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="rIdPicture1"/>` +
		`<a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
		`<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1800000" cy="1800000"/></a:xfrm>` +
		`<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
		`</pic:pic></a:graphicData></a:graphic>` +
		`</wp:inline></w:drawing></w:r>`
}

func addImageRelationship(rels []byte, ext string) []byte {
	rel := `<Relationship Id="rIdPicture1"` +
		` Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image"` +
		` Target="media/picture.` + ext + `"/>`
	s := string(rels)

	return []byte(strings.Replace(s, "</Relationships>", rel+"</Relationships>", 1))
}

func addImageContentType(contentTypes []byte, ext string) []byte {
	def := `<Default Extension="` + ext + `" ContentType="` + imageMIME(ext) + `"/>`
	s := string(contentTypes)

	return []byte(strings.Replace(s, "</Types>", def+"</Types>", 1))
}

func imageMIME(ext string) string {
	switch ext {
	case "jpg", "jpeg":
		return "image/jpeg"
	case "gif":
		return "image/gif"
	default:
		return "image/png"
	}
}

func escapeXML(s string) string {
	var buf bytes.Buffer

	_ = xml.EscapeText(&buf, []byte(s))

	return buf.String()
}

// RenderHTML renders the resume as a standalone HTML document; matched skills
// are wrapped in <b>.
func RenderHTML(data Data, out io.Writer) error {
	funcs := template.FuncMap{
		"skillsHTML": func(skills []Skill) template.HTML {
			ordered := make([]Skill, len(skills))
			copy(ordered, skills)
			sort.SliceStable(ordered, func(i, j int) bool { return ordered[i].Matched && !ordered[j].Matched })

			parts := make([]string, 0, len(ordered))

			for _, skill := range ordered {
				if skill.Matched {
					parts = append(parts, "<b>"+template.HTMLEscapeString(skill.Name)+"</b>")
				} else {
					parts = append(parts, template.HTMLEscapeString(skill.Name))
				}
			}

			//nolint:gosec // skill names are HTML-escaped above
			return template.HTML(strings.Join(parts, ", "))
		},
	}

	tpl, err := template.New("resume").Funcs(funcs).Parse(htmlTemplate)
	if err != nil {
		return fmt.Errorf("failed to parse HTML template: %w", err)
	}

	err = tpl.Execute(out, data)
	if err != nil {
		return fmt.Errorf("failed to render HTML: %w", err)
	}

	return nil
}

const htmlTemplate = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>{{.Name}} {{.FamilyName}} - Resume</title>
<style>body{font-family:sans-serif;max-width:800px;margin:2em auto} h1{margin-bottom:0}
.muted{color:#555} section{margin-top:1.5em}</style>
</head>
<body>
<h1>{{.Name}} {{.FamilyName}}</h1>
<p class="muted">{{.Email}}{{if .Phone}} - {{.Phone}}{{end}}</p>
{{if .Skills}}<section><h2>Skills</h2><p>{{skillsHTML .Skills}}</p></section>{{end}}
{{if .Experience}}<section><h2>Experience</h2>
{{range .Experience}}<h3>{{.Title}}{{if .Subtitle}} - {{.Subtitle}}{{end}}</h3>
{{if .Dates}}<p class="muted">{{.Dates}}</p>{{end}}
{{if .Description}}<p>{{.Description}}</p>{{end}}
{{if .Skills}}<p>{{skillsHTML .Skills}}</p>{{end}}{{end}}</section>{{end}}
{{if .Education}}<section><h2>Education</h2>
{{range .Education}}<h3>{{.Title}}{{if .Subtitle}} - {{.Subtitle}}{{end}}</h3>
{{if .Dates}}<p class="muted">{{.Dates}}</p>{{end}}
{{if .Skills}}<p>{{skillsHTML .Skills}}</p>{{end}}{{end}}</section>{{end}}
{{if .Projects}}<section><h2>Projects</h2>
{{range .Projects}}<h3>{{.Title}}</h3>
{{if .Description}}<p>{{.Description}}</p>{{end}}
{{if .Skills}}<p>{{skillsHTML .Skills}}</p>{{end}}{{end}}</section>{{end}}
</body>
</html>
`

// DefaultTemplateDocx is the embedded default resume template.
//
//go:embed assets/default-template.docx
var DefaultTemplateDocx []byte

// DefaultTemplateName is the display name of the embedded default template.
const DefaultTemplateName = "Default"
