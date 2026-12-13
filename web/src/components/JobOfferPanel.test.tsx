import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

afterEach(cleanup);
import { JobOfferPanel } from "./JobOfferPanel";
import type { MatchResult } from "../types";

const noop = () => {};
const emptySet: ReadonlySet<string> = new Set();

function renderPanel(
  overrides: Partial<Parameters<typeof JobOfferPanel>[0]> = {},
) {
  const props = {
    keywords: [],
    deactivated: emptySet,
    matchResult: null,
    onLoad: noop,
    onFetchUrl: noop,
    onDeactivate: noop,
    onCreateSkill: noop,
    ...overrides,
  };
  return render(<JobOfferPanel {...props} />);
}

test("renders URL input, text area and Load button", () => {
  renderPanel();
  expect(screen.getByLabelText(/job offer url/i)).toBeTruthy();
  expect(screen.getByLabelText(/paste job offer text/i)).toBeTruthy();
  expect(screen.getByRole("button", { name: /^load$/i })).toBeTruthy();
});

test("Load button passes the pasted text to onLoad", () => {
  const onLoad = vi.fn();
  renderPanel({ onLoad });
  fireEvent.change(screen.getByLabelText(/paste job offer text/i), {
    target: { value: "We need a Go developer" },
  });
  fireEvent.click(screen.getByRole("button", { name: /^load$/i }));
  expect(onLoad).toHaveBeenCalledWith("We need a Go developer");
});

test("Load from URL passes the url and a fill callback to onFetchUrl", () => {
  const onFetchUrl = vi.fn();
  renderPanel({ onFetchUrl });
  fireEvent.change(screen.getByLabelText(/job offer url/i), {
    target: { value: "https://example.com/job" },
  });
  fireEvent.click(screen.getByRole("button", { name: /load from url/i }));
  expect(onFetchUrl).toHaveBeenCalledWith(
    "https://example.com/job",
    expect.any(Function),
  );
});

test("shows all detected skills as colored tags when keywords and matchResult are set", () => {
  const matchResult: MatchResult = { matched: ["Go"], unmatched: ["COBOL"] };
  renderPanel({ keywords: ["Go", "COBOL"], matchResult });
  expect(screen.getByText(/detected skills \(2\)/i)).toBeTruthy();
  const goTag = screen.getByText("Go");
  const cobolTag = screen.getByText("COBOL");
  expect(goTag.className).toContain("tag-matched");
  expect(cobolTag.className).toContain("tag-unmatched");
});

test("all detected skills show as unmatched when matchResult is null", () => {
  renderPanel({ keywords: ["Go", "Docker"] });
  expect(screen.getByText(/detected skills \(2\)/i)).toBeTruthy();
  expect(screen.getByText("Go").className).toContain("tag-unmatched");
  expect(screen.getByText("Docker").className).toContain("tag-unmatched");
});

test("clicking a detected skill tag calls onDeactivate", () => {
  const onDeactivate = vi.fn();
  renderPanel({ keywords: ["Go", "Docker"], onDeactivate });
  fireEvent.click(screen.getByText("Go"));
  expect(onDeactivate).toHaveBeenCalledWith("Go");
});

test("deactivated skills show with tag-deactivated (grey) class", () => {
  const deactivated: ReadonlySet<string> = new Set(["go"]);
  const matchResult: MatchResult = { matched: ["Go"], unmatched: ["Docker"] };
  renderPanel({ keywords: ["Go", "Docker"], deactivated, matchResult });
  const goTag = screen.getByText("Go");
  expect(goTag.className).toContain("tag-deactivated");
  expect(goTag.className).not.toContain("tag-matched");
  const dockerTag = screen.getByText("Docker");
  expect(dockerTag.className).toContain("tag-unmatched");
  expect(dockerTag.className).not.toContain("tag-deactivated");
});

test("selecting text in the offer shows a confirmation modal", () => {
  renderPanel();
  // Simulate window.getSelection returning text
  const originalGetSelection = window.getSelection;
  window.getSelection = () =>
    ({ toString: () => "Kubernetes" }) as unknown as Selection;
  fireEvent.mouseUp(screen.getByLabelText(/paste job offer text/i));
  window.getSelection = originalGetSelection;
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(screen.getByText(/add skill/i)).toBeTruthy();
  expect(screen.getByText(/kubernetes/i)).toBeTruthy();
});

test("confirming the modal calls onCreateSkill with the selected text", () => {
  const onCreateSkill = vi.fn();
  renderPanel({ onCreateSkill });
  const originalGetSelection = window.getSelection;
  window.getSelection = () =>
    ({ toString: () => "Terraform" }) as unknown as Selection;
  fireEvent.mouseUp(screen.getByLabelText(/paste job offer text/i));
  window.getSelection = originalGetSelection;
  fireEvent.click(screen.getByRole("button", { name: /yes, add it/i }));
  expect(onCreateSkill).toHaveBeenCalledWith("Terraform", "");
});

test("cancelling the modal does not call onCreateSkill", () => {
  const onCreateSkill = vi.fn();
  renderPanel({ onCreateSkill });
  const originalGetSelection = window.getSelection;
  window.getSelection = () =>
    ({ toString: () => "Terraform" }) as unknown as Selection;
  fireEvent.mouseUp(screen.getByLabelText(/paste job offer text/i));
  window.getSelection = originalGetSelection;
  fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
  expect(onCreateSkill).not.toHaveBeenCalled();
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("skill tags are draggable when not deactivated", () => {
  renderPanel({ keywords: ["Go", "Docker"] });
  const goTag = screen.getByText("Go");
  expect(goTag).toHaveProperty("draggable", true);
});

test("deactivated skill tags are not draggable", () => {
  const deactivated: ReadonlySet<string> = new Set(["go"]);
  renderPanel({ keywords: ["Go", "Docker"], deactivated });
  const goTag = screen.getByText("Go");
  expect(goTag).toHaveProperty("draggable", false);
  const dockerTag = screen.getByText("Docker");
  expect(dockerTag).toHaveProperty("draggable", true);
});

test("drag start sets the skill name in dataTransfer", () => {
  renderPanel({ keywords: ["Go"] });
  const goTag = screen.getByText("Go");
  const dataTransfer = {
    setData: vi.fn(),
    effectAllowed: "",
  };
  fireEvent.dragStart(goTag, { dataTransfer });
  expect(dataTransfer.setData).toHaveBeenCalledWith("text/plain", "Go");
  expect(dataTransfer.effectAllowed).toBe("copy");
});

test("shows match percentage when keywords and matchResult are present", () => {
  const matchResult: MatchResult = {
    matched: ["Go", "Docker"],
    unmatched: ["Kubernetes", "COBOL"],
  };
  renderPanel({
    keywords: ["Go", "Docker", "Kubernetes", "COBOL"],
    matchResult,
  });
  expect(screen.getByText(/match: 50% \(2\/4\)/i)).toBeTruthy();
});

test("match percentage is hidden when no keywords", () => {
  renderPanel({ keywords: [], matchResult: { matched: [], unmatched: [] } });
  expect(screen.queryByText(/match:/i)).toBeNull();
});

test("match percentage is hidden when matchResult is null", () => {
  renderPanel({ keywords: ["Go", "Docker"], matchResult: null });
  expect(screen.queryByText(/match:/i)).toBeNull();
});

test("match percentage accounts for deactivated keywords", () => {
  const deactivated: ReadonlySet<string> = new Set(["cobol"]);
  const matchResult: MatchResult = {
    matched: ["Go", "Docker"],
    unmatched: ["Kubernetes"],
  };
  renderPanel({
    keywords: ["Go", "Docker", "Kubernetes", "COBOL"],
    deactivated,
    matchResult,
  });
  // 3 active (COBOL deactivated), 2 matched → 67%
  expect(screen.getByText(/match: 67% \(2\/3\)/i)).toBeTruthy();
});

test("match percentage shows 100% when all active keywords matched", () => {
  const matchResult: MatchResult = { matched: ["Go", "Docker"], unmatched: [] };
  renderPanel({ keywords: ["Go", "Docker"], matchResult });
  expect(screen.getByText(/match: 100% \(2\/2\)/i)).toBeTruthy();
});
