import { useEffect, useState } from "react";
import type { Template } from "../types";

interface GenerateModalProps {
  open: boolean;
  templates: Template[];
  generating: boolean;
  onClose: () => void;
  onGenerate: (format: "docx" | "html", templateId?: number) => void;
  onUploadTemplate: (name: string, file: File) => void;
  onDeleteTemplate: (id: number) => void;
}

export default function GenerateModal({
  open,
  templates,
  generating,
  onClose,
  onGenerate,
  onUploadTemplate,
  onDeleteTemplate,
}: GenerateModalProps) {
  const [format, setFormat] = useState<"docx" | "html">("docx");
  const [templateId, setTemplateId] = useState<number | undefined>(undefined);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");

  useEffect(() => {
    if (open && templates.length > 0) {
      setTemplateId((current) => current ?? templates[0].id);
    }
  }, [open, templates]);

  if (!open) {
    return null;
  }

  const submitUpload = () => {
    if (file && name.trim()) {
      onUploadTemplate(name.trim(), file);
      setFile(null);
      setName("");
    }
  };

  return (
    <div className="modal" role="dialog" aria-label="Generate resume">
      <div className="modal-content">
        <h2>Generate resume</h2>

        <div className="input-group">
          <label htmlFor="generate-format">Format:</label>
          <select
            id="generate-format"
            value={format}
            onChange={(e) => setFormat(e.target.value as "docx" | "html")}
          >
            <option value="docx">Word (.docx)</option>
            <option value="html">HTML</option>
          </select>
        </div>

        {format === "docx" && (
          <div className="input-group">
            <label htmlFor="generate-template">Template:</label>
            <select
              id="generate-template"
              value={templateId ?? ""}
              onChange={(e) => setTemplateId(Number(e.target.value))}
            >
              {templates.length === 0 && (
                <option value="">No templates yet</option>
              )}
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.tag_count} tags)
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="input-group">
          <label htmlFor="template-upload-name">Upload template (.docx):</label>
          <input
            id="template-upload-name"
            type="text"
            placeholder="Template name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            aria-label="Template file"
            type="file"
            accept=".docx"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <button onClick={submitUpload} disabled={!file || !name.trim()}>
            Upload
          </button>
        </div>

        <ul>
          {templates.map((t) => (
            <li key={t.id}>
              {t.name}
              <button onClick={() => onDeleteTemplate(t.id)}>Delete</button>
            </li>
          ))}
        </ul>

        <div className="btn-group">
          <button
            className="btn btn-primary"
            disabled={generating || (format === "docx" && !templateId)}
            onClick={() => onGenerate(format, templateId)}
          >
            {generating ? "Generating..." : "Generate"}
          </button>
          <button onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
