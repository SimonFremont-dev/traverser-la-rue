//nolint:exhaustruct,exhaustruct_v5 // test fixtures use partial struct literals
package resume

import (
	"archive/zip"
	"bytes"
	"io"
	"strings"
	"testing"
)

func TestDefaultTemplateRenders(t *testing.T) {
	data := Data{
		Name: "Jane", FamilyName: "Doe", Email: "jane@example.com", Phone: "+33",
		Skills:     []Skill{{Name: "Go", Matched: true}, {Name: "Cooking", Matched: false}},
		Experience: []Section{{Title: "Dev", Subtitle: "Acme", Dates: "2020 - present", Description: "Built", Skills: []Skill{{Name: "Go", Matched: true}}}},
		Education:  []Section{{Title: "MSc", Subtitle: "Uni"}},
		Projects:   []Section{{Title: "CV Builder"}},
	}
	out := new(bytes.Buffer)
	if err := RenderDocx("../../examples/resume/default-template.docx", data, out); err != nil {
		t.Fatalf("render: %v", err)
	}
	zr, err := zip.NewReader(bytes.NewReader(out.Bytes()), int64(out.Len()))
	if err != nil {
		t.Fatalf("not a zip: %v", err)
	}
	for _, f := range zr.File {
		if f.Name == "word/document.xml" {
			rc, _ := f.Open()
			b, _ := io.ReadAll(rc)
			_ = rc.Close()
			doc := string(b)
			for _, want := range []string{"Jane Doe", "jane@example.com", "Dev", "Acme", "MSc", "CV Builder"} {
				if !strings.Contains(doc, want) {
					t.Errorf("missing %q", want)
				}
			}
			// {{picture}} is left as-is when no picture is set; all others must be replaced
			leftover := strings.ReplaceAll(doc, "{{picture}}", "")
			if strings.Contains(leftover, "{{") {
				t.Errorf("unreplaced tags remain: %s", doc)
			}
			if !strings.Contains(doc, "<w:b/>") {
				t.Error("expected bold runs for matched skills")
			}
		}
	}
}
