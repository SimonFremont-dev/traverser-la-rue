import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(cleanup);
import { expect, test, vi } from "vitest";
import GenerateModal from "./GenerateModal";
import type { Template } from "../types";

const templates: Template[] = [
  { id: 1, name: "Standard", format: "docx", file_path: "a", tag_count: 9 },
  { id: 2, name: "Compact", format: "docx", file_path: "b", tag_count: 5 },
];

function renderModal(
  overrides: Partial<Parameters<typeof GenerateModal>[0]> = {},
) {
  const props = {
    open: true,
    templates,
    generating: false,
    onClose: vi.fn(),
    onGenerate: vi.fn(),
    onUploadTemplate: vi.fn(),
    onDeleteTemplate: vi.fn(),
    ...overrides,
  };
  render(<GenerateModal {...props} />);
  return props;
}

test("renders nothing when closed", () => {
  renderModal({ open: false });
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("lists templates and generates docx with the first template preselected", () => {
  const props = renderModal();
  expect(screen.getByText(/Standard \(9 tags\)/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  expect(props.onGenerate).toHaveBeenCalledWith("docx", 1);
});

test("html format does not require a template", () => {
  const props = renderModal({ templates: [] });
  fireEvent.change(screen.getByLabelText(/Format/), {
    target: { value: "html" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  expect(props.onGenerate).toHaveBeenCalledWith("html", undefined);
});

test("upload button disabled until name and file are set", () => {
  renderModal();
  expect(screen.getByRole("button", { name: "Upload" })).toHaveProperty(
    "disabled",
    true,
  );
});
