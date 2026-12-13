//nolint:exhaustruct,exhaustruct_v5 // test fixtures use partial struct literals
package resume

import (
	"archive/zip"
	"bytes"
	"io"
	"os"
	"regexp"
	"slices"
	"strings"
	"testing"
)

// buildTestDocx creates a minimal .docx fixture with the given document.xml body.
func buildTestDocx(t *testing.T, documentXML string) string {
	t.Helper()

	buf := new(bytes.Buffer)
	zw := zip.NewWriter(buf)

	contentTypes := `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`

	rels := `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`

	docRels := `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
</Relationships>`

	for name, content := range map[string]string{
		"[Content_Types].xml":          contentTypes,
		"_rels/.rels":                  rels,
		"word/_rels/document.xml.rels": docRels,
		"word/document.xml":            documentXML,
	} {
		w, err := zw.Create(name)
		if err != nil {
			t.Fatalf("failed to create zip entry %s: %v", name, err)
		}
		if _, err := w.Write([]byte(content)); err != nil {
			t.Fatalf("failed to write zip entry %s: %v", name, err)
		}
	}

	if err := zw.Close(); err != nil {
		t.Fatalf("failed to close zip: %v", err)
	}

	path := t.TempDir() + "/template.docx"
	if err := os.WriteFile(path, buf.Bytes(), 0o600); err != nil {
		t.Fatalf("failed to write fixture: %v", err)
	}

	return path
}

func testData() Data {
	return Data{
		Name:       "Jane",
		FamilyName: "Doe",
		Email:      "jane@example.com",
		Phone:      "+33 6 00 00 00 00",
		Skills: []Skill{
			{Name: "Docker", Matched: true},
			{Name: "Go", Matched: true},
			{Name: "Cooking", Matched: false},
		},
		Experience: []Section{
			{
				Title:       "Senior Dev",
				Subtitle:    "Tech Corp",
				Dates:       "2020-01 - present",
				Description: "Built things",
				Skills:      []Skill{{Name: "Go", Matched: true}, {Name: "AWS", Matched: false}},
			},
		},
		Education: []Section{
			{Title: "MSc Computer Science", Subtitle: "Uni", Dates: "2015 - 2017"},
		},
		Projects: []Section{
			{Title: "CV Builder", Description: "This app", Skills: []Skill{{Name: "Go", Matched: true}}},
		},
	}
}

const fixtureDoc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body>
<w:p><w:r><w:t xml:space="preserve">{{name}} {{family_name}}</w:t></w:r></w:p>
<w:p><w:r><w:t xml:space="preserve">{{email}} {{phone}}</w:t></w:r></w:p>
<w:p><w:r><w:t xml:space="preserve">{{picture}}</w:t></w:r></w:p>
<w:p><w:r><w:t xml:space="preserve">{{skills}}</w:t></w:r></w:p>
<w:p><w:r><w:t xml:space="preserve">{{experience}}</w:t></w:r></w:p>
<w:p><w:r><w:t xml:space="preserve">{{education}}</w:t></w:r></w:p>
<w:p><w:r><w:t xml:space="preserve">{{projects}}</w:t></w:r></w:p>
<w:p><w:r><w:t xml:space="preserve">{{unknown_tag}}</w:t></w:r></w:p>
</w:body>
</w:document>`

func renderToDocumentXML(t *testing.T, data Data) string {
	t.Helper()

	path := buildTestDocx(t, fixtureDoc)
	out := new(bytes.Buffer)

	if err := RenderDocx(path, data, out); err != nil {
		t.Fatalf("RenderDocx failed: %v", err)
	}

	zr, err := zip.NewReader(bytes.NewReader(out.Bytes()), int64(out.Len()))
	if err != nil {
		t.Fatalf("output is not a valid zip: %v", err)
	}

	for _, f := range zr.File {
		if f.Name == "word/document.xml" {
			rc, err := f.Open()
			if err != nil {
				t.Fatalf("failed to open document.xml: %v", err)
			}
			defer func() { _ = rc.Close() }()

			b, err := io.ReadAll(rc)
			if err != nil {
				t.Fatalf("failed to read document.xml: %v", err)
			}

			return string(b)
		}
	}

	t.Fatal("word/document.xml missing from output")

	return ""
}

func TestRenderDocxReplacesSimpleTags(t *testing.T) {
	doc := renderToDocumentXML(t, testData())

	if !strings.Contains(doc, "Jane Doe") {
		t.Error("expected name replaced")
	}
	if !strings.Contains(doc, "jane@example.com +33 6 00 00 00 00") {
		t.Error("expected email/phone replaced")
	}
	if strings.Contains(doc, "{{name}}") || strings.Contains(doc, "{{email}}") {
		t.Error("expected no remaining simple tags")
	}
	if !strings.Contains(doc, "{{unknown_tag}}") {
		t.Error("expected unknown tags to be left as-is")
	}
}

func TestRenderDocxBoldMatchedSkillsFirst(t *testing.T) {
	doc := renderToDocumentXML(t, testData())

	boldRe := regexp.MustCompile(`(?s)<w:r><w:rPr><w:b/></w:rPr><w:t[^>]*>([^<]*)</w:t></w:r>`)
	bold := boldRe.FindAllStringSubmatch(doc, -1)

	boldTexts := make([]string, 0, len(bold))
	for _, m := range bold {
		boldTexts = append(boldTexts, m[1])
	}

	joined := strings.Join(boldTexts, "|")
	if !strings.Contains(joined, "Go") || !strings.Contains(joined, "Docker") {
		t.Errorf("expected matched skills bold, got %v", boldTexts)
	}
	if strings.Contains(joined, "Cooking") {
		t.Errorf("unmatched skill should not be bold, got %v", boldTexts)
	}

	// In the {{skills}} list, matched skills must come before unmatched ones.
	skillsIdx := strings.Index(doc, "Docker")
	cookingIdx := strings.Index(doc, "Cooking")
	if skillsIdx == -1 || cookingIdx == -1 || skillsIdx > cookingIdx {
		t.Errorf("expected matched skill before unmatched in skills list (docker=%d cooking=%d)", skillsIdx, cookingIdx)
	}
}

func TestRenderDocxSections(t *testing.T) {
	doc := renderToDocumentXML(t, testData())

	for _, want := range []string{"Senior Dev", "Tech Corp", "2020-01 - present", "Built things", "MSc Computer Science", "CV Builder"} {
		if !strings.Contains(doc, want) {
			t.Errorf("expected section content %q in document", want)
		}
	}
	if strings.Contains(doc, "{{experience}}") || strings.Contains(doc, "{{education}}") || strings.Contains(doc, "{{projects}}") {
		t.Error("expected section tags replaced")
	}
}

func TestRenderDocxPicture(t *testing.T) {
	data := testData()
	data.Picture = []byte{0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3}
	data.PictureExt = "png"

	path := buildTestDocx(t, fixtureDoc)
	out := new(bytes.Buffer)

	if err := RenderDocx(path, data, out); err != nil {
		t.Fatalf("RenderDocx failed: %v", err)
	}

	zr, err := zip.NewReader(bytes.NewReader(out.Bytes()), int64(out.Len()))
	if err != nil {
		t.Fatalf("output is not a valid zip: %v", err)
	}

	names := make([]string, 0, len(zr.File))
	for _, f := range zr.File {
		names = append(names, f.Name)
	}

	if !contains(names, "word/media/picture.png") {
		t.Errorf("expected picture embedded in media, got %v", names)
	}

	doc := readZipEntry(t, zr, "word/document.xml")
	if !strings.Contains(doc, "<w:drawing>") {
		t.Error("expected drawing element for picture")
	}
	if strings.Contains(doc, "{{picture}}") {
		t.Error("expected picture tag replaced")
	}

	rels := readZipEntry(t, zr, "word/_rels/document.xml.rels")
	if !strings.Contains(rels, "media/picture.png") {
		t.Error("expected relationship to picture media")
	}

	ct := readZipEntry(t, zr, "[Content_Types].xml")
	if !strings.Contains(ct, "image/png") {
		t.Error("expected content type for png")
	}
}

func TestRenderDocxWithoutPicture(t *testing.T) {
	doc := renderToDocumentXML(t, testData())
	if strings.Contains(doc, "<w:drawing>") {
		t.Error("expected no drawing when no picture set")
	}
	if !strings.Contains(doc, "{{picture}}") {
		t.Error("expected picture tag left as-is when no picture set")
	}
}

func TestRenderHTML(t *testing.T) {
	out := new(bytes.Buffer)
	if err := RenderHTML(testData(), out); err != nil {
		t.Fatalf("RenderHTML failed: %v", err)
	}
	html := out.String()

	for _, want := range []string{"Jane", "Doe", "jane@example.com", "Senior Dev", "Tech Corp", "<b>Go</b>", "Docker"} {
		if !strings.Contains(html, want) {
			t.Errorf("expected %q in HTML output", want)
		}
	}
	if strings.Contains(html, "Cooking</b>") {
		t.Error("unmatched skill should not be bold in HTML")
	}
}

func TestCountTags(t *testing.T) {
	got := CountTags(fixtureDoc)
	if got != 10 {
		t.Fatalf("expected 10 tags, got %d", got)
	}
}

func contains(list []string, item string) bool {
	return slices.Contains(list, item)
}

func readZipEntry(t *testing.T, zr *zip.Reader, name string) string {
	t.Helper()

	for _, f := range zr.File {
		if f.Name == name {
			rc, err := f.Open()
			if err != nil {
				t.Fatalf("failed to open %s: %v", name, err)
			}
			defer func() { _ = rc.Close() }()

			b, err := io.ReadAll(rc)
			if err != nil {
				t.Fatalf("failed to read %s: %v", name, err)
			}

			return string(b)
		}
	}

	t.Fatalf("entry %s missing", name)

	return ""
}
