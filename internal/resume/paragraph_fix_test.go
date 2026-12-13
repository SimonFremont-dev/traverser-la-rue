//nolint:exhaustruct,exhaustruct_v5 // test fixtures use partial structs
package resume_test

import (
	"archive/zip"
	"bytes"
	"encoding/xml"
	"io"
	"regexp"
	"slices"
	"strings"
	"testing"

	"github.com/SimonFremont-dev/traverser-la-rue/internal/resume"
)

// hasNestedParagraph reports whether any <w:p> element directly contains another
// <w:p> child, which is invalid in DOCX.
func hasNestedParagraph(docXML string) bool {
	var stack []string
	decoder := xml.NewDecoder(strings.NewReader(docXML))
	for {
		tok, err := decoder.Token()
		if err != nil {
			break
		}
		switch el := tok.(type) {
		case xml.StartElement:
			if el.Name.Local == "p" && slices.Contains(stack, "p") {
				return true
			}
			stack = append(stack, el.Name.Local)
		case xml.EndElement:
			if len(stack) > 0 {
				stack = stack[:len(stack)-1]
			}
		}
	}
	return false
}

// TestRenderDocxNoNestedParagraphs verifies that block-level sections are not
// nested inside <w:p> (which Word/text-extraction drops).
func TestRenderDocxNoNestedParagraphs(t *testing.T) {
	data := resume.Data{
		Name:       "Simon",
		FamilyName: "Frémont",
		Email:      "simon@example.com",
		Skills:     []resume.Skill{{Name: "Go", Matched: true}},
		Experience: []resume.Section{{
			Title: "Lead Developer", Subtitle: "Highco", Dates: "2020 - present",
			Skills: []resume.Skill{{Name: "Go"}, {Name: "Docker"}},
		}},
		Education: []resume.Section{{
			Title: "MSc", Subtitle: "TestUni",
			Skills: []resume.Skill{{Name: "Python"}},
		}},
		Projects: []resume.Section{{
			Title:  "MyProject",
			Skills: []resume.Skill{{Name: "Rust"}},
		}},
	}

	buf := new(bytes.Buffer)
	if err := resume.RenderDocx("assets/default-template.docx", data, buf); err != nil {
		t.Fatal(err)
	}

	zr, err := zip.NewReader(bytes.NewReader(buf.Bytes()), int64(buf.Len()))
	if err != nil {
		t.Fatal(err)
	}

	for _, f := range zr.File {
		if f.Name != "word/document.xml" {
			continue
		}
		rc, _ := f.Open()
		content, _ := io.ReadAll(rc)
		_ = rc.Close()
		doc := string(content)

		// 1. No remaining structural tags (except {{picture}})
		remaining := regexp.MustCompile(`\{\{(experience|education|projects|skills)\}\}`).FindAllString(doc, -1)
		if len(remaining) > 0 {
			t.Errorf("unreplaced structural tags: %v", remaining)
		}

		// 2. No nested <w:p> inside <w:p> — parse XML and walk the tree
		if hasNestedParagraph(doc) {
			t.Error("found nested <w:p> inside <w:p> — invalid DOCX")
		}

		// 3. Extract visible text (concatenate all <w:t> contents) and check sections
		textRe := regexp.MustCompile(`(?s)<w:t[^>]*>([^<]*)</w:t>`)
		var visibleText strings.Builder
		for _, m := range textRe.FindAllStringSubmatch(doc, -1) {
			visibleText.WriteString(m[1])
			visibleText.WriteString("\n")
		}
		text := visibleText.String()

		for _, want := range []string{"Lead Developer", "Highco", "MSc", "TestUni", "MyProject", "Docker", "Python", "Rust"} {
			if !strings.Contains(text, want) {
				t.Errorf("visible text missing %q\nFull text:\n%s", want, text)
			}
		}
	}
}
