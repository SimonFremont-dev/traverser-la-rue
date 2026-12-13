import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

afterEach(cleanup);
import { MainPanel } from "./MainPanel";
import type { MatchResult, Profile, SelectedItem } from "../types";

const profile: Profile = {
  id: 1,
  name: "Jane",
  family_name: "Doe",
  email: "jane@example.com",
  experience: [
    {
      id: 10,
      profile_id: 1,
      position: "Backend Dev",
      company: "Acme",
      start_date: "2020-01-01",
      end_date: "2023-01-31",
      description: "Built APIs",
      include_in_export: true,
      skills: [
        { id: 100, name: "Go", source: "db" },
        { id: 101, name: "Docker", source: "db" },
      ],
    },
  ],
  education: [
    {
      id: 20,
      profile_id: 1,
      institution: "MIT",
      degree: "MSc",
      field_of_study: "CS",
      include_in_export: false,
      skills: [],
    },
  ],
  projects: [
    {
      id: 30,
      profile_id: 1,
      name: "cv-builder",
      description: "This app",
      include_in_export: true,
      skills: [{ id: 102, name: "React", source: "custom" }],
    },
  ],
  custom_skills: [{ id: 102, profile_id: 1, name: "React" }],
};

function renderPanel(overrides: Partial<Parameters<typeof MainPanel>[0]> = {}) {
  const props: Parameters<typeof MainPanel>[0] = {
    profile,
    selected: null,
    matchResult: null,
    onProfileFieldChange: vi.fn(),
    onSelectItem: vi.fn(),
    onAddItem: vi.fn(),
    onUpdateItem: vi.fn(),
    onDeleteItem: vi.fn(),
    onToggleInclude: vi.fn(),
    onSave: vi.fn(),
    onGenerate: vi.fn(),
    onUploadPicture: vi.fn(),
    ...overrides,
  };
  render(<MainPanel {...props} />);
  return props;
}

test("renders profile name and email inputs plus all item sections", () => {
  renderPanel();
  expect(screen.getByLabelText(/^name/i)).toHaveProperty("value", "Jane");
  expect(screen.getByLabelText(/family name/i)).toHaveProperty("value", "Doe");
  expect(screen.getByLabelText(/email/i)).toHaveProperty(
    "value",
    "jane@example.com",
  );
  expect(screen.getByText("Backend Dev")).toBeTruthy();
  expect(screen.getByText("MIT")).toBeTruthy();
  expect(screen.getByText("cv-builder")).toBeTruthy();
  expect(screen.getByRole("button", { name: /save/i })).toBeTruthy();
  expect(screen.getByRole("button", { name: /generate/i })).toBeTruthy();
});

test("clicking an item selects it with its kind", () => {
  const props = renderPanel();
  fireEvent.click(screen.getByText("Backend Dev"));
  expect(props.onSelectItem).toHaveBeenCalledWith({
    kind: "experience",
    item: profile.experience[0],
  } satisfies SelectedItem);
  fireEvent.click(screen.getByText("cv-builder"));
  expect(props.onSelectItem).toHaveBeenCalledWith({
    kind: "project",
    item: profile.projects[0],
  } satisfies SelectedItem);
});

test("delete buttons call onDeleteItem with the right kind and item", () => {
  const props = renderPanel();
  const deleteButtons = screen.getAllByRole("button", { name: /delete/i });
  fireEvent.click(deleteButtons[0]);
  expect(props.onDeleteItem).toHaveBeenCalledWith({
    kind: "experience",
    item: profile.experience[0],
  } satisfies SelectedItem);
});

test("edit button calls onSelectItem so the item opens for editing", () => {
  const props = renderPanel();
  const editButtons = screen.getAllByRole("button", { name: /edit/i });
  fireEvent.click(editButtons[1]);
  expect(props.onSelectItem).toHaveBeenCalledWith({
    kind: "education",
    item: profile.education[0],
  } satisfies SelectedItem);
});

test("no include checkboxes before matching; checkboxes appear after match", () => {
  const { unmount } = render(
    <MainPanel
      profile={profile}
      selected={null}
      matchResult={null}
      onProfileFieldChange={vi.fn()}
      onSelectItem={vi.fn()}
      onAddItem={vi.fn()}
      onUpdateItem={vi.fn()}
      onDeleteItem={vi.fn()}
      onToggleInclude={vi.fn()}
      onSave={vi.fn()}
      onGenerate={vi.fn()}
      onUploadPicture={vi.fn()}
    />,
  );
  expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
  unmount();

  const matchResult: MatchResult = { matched: ["Go"], unmatched: ["COBOL"] };
  renderPanel({ matchResult });
  const checkboxes = screen.getAllByRole("checkbox");
  expect(checkboxes).toHaveLength(3);
  expect(checkboxes[0]).toHaveProperty("checked", true);
  expect(checkboxes[1]).toHaveProperty("checked", false);
});

test("toggling an include checkbox calls onToggleInclude", () => {
  const matchResult: MatchResult = { matched: ["Go"], unmatched: [] };
  const props = renderPanel({ matchResult });
  const checkboxes = screen.getAllByRole("checkbox");
  fireEvent.click(checkboxes[1]);
  expect(props.onToggleInclude).toHaveBeenCalledWith(
    { kind: "education", item: profile.education[0] } satisfies SelectedItem,
    true,
  );
});

test("common skills are highlighted when matched", () => {
  const matchResult: MatchResult = { matched: ["go"], unmatched: [] };
  const { container } = render(
    <MainPanel
      profile={profile}
      selected={null}
      matchResult={matchResult}
      onProfileFieldChange={vi.fn()}
      onSelectItem={vi.fn()}
      onAddItem={vi.fn()}
      onUpdateItem={vi.fn()}
      onDeleteItem={vi.fn()}
      onToggleInclude={vi.fn()}
      onSave={vi.fn()}
      onGenerate={vi.fn()}
      onUploadPicture={vi.fn()}
    />,
  );
  const highlighted = container.querySelectorAll(".skill-tag.matched");
  expect(highlighted.length).toBeGreaterThanOrEqual(1);
  expect(highlighted[0].textContent).toBe("Go");
});

test("add experience form calls onAddItem with kind experience", () => {
  const props = renderPanel();
  fireEvent.change(screen.getByLabelText(/job title/i), {
    target: { value: "Intern" },
  });
  fireEvent.change(screen.getByLabelText(/company/i), {
    target: { value: "Globex" },
  });
  fireEvent.click(screen.getByRole("button", { name: /add experience/i }));
  expect(props.onAddItem).toHaveBeenCalledWith(
    "experience",
    expect.objectContaining({ position: "Intern", company: "Globex" }),
  );
});

test("editing an experience sends the modified start and end dates", () => {
  const props = renderPanel();
  const editButtons = screen.getAllByRole("button", { name: /edit/i });
  fireEvent.click(editButtons[0]);
  const form = document.querySelector(".item-edit-form");
  expect(form).toBeTruthy();
  const withinForm = within(form as HTMLElement);
  fireEvent.change(withinForm.getByLabelText(/start date/i), {
    target: { value: "2021-06-01" },
  });
  fireEvent.change(withinForm.getByLabelText(/end date/i), {
    target: { value: "2024-03-15" },
  });
  fireEvent.click(withinForm.getByRole("button", { name: /save/i }));
  expect(props.onUpdateItem).toHaveBeenCalledWith(
    { kind: "experience", item: profile.experience[0] } satisfies SelectedItem,
    expect.objectContaining({
      position: "Backend Dev",
      company: "Acme",
      start_date: "2021-06-01",
      end_date: "2024-03-15",
    }),
  );
});

test("clearing the end date in the edit form sends undefined so it shows as Present", () => {
  const props = renderPanel();
  const editButtons = screen.getAllByRole("button", { name: /edit/i });
  fireEvent.click(editButtons[0]);
  const form = document.querySelector(".item-edit-form");
  const withinForm = within(form as HTMLElement);
  fireEvent.change(withinForm.getByLabelText(/end date/i), {
    target: { value: "" },
  });
  fireEvent.click(withinForm.getByRole("button", { name: /save/i }));
  expect(props.onUpdateItem).toHaveBeenCalledWith(
    { kind: "experience", item: profile.experience[0] } satisfies SelectedItem,
    expect.anything(),
  );
  const body = vi.mocked(props.onUpdateItem).mock.calls[0][1] as Record<
    string,
    unknown
  >;
  expect(body.end_date).toBeUndefined();
});

test("save and generate buttons call their handlers", () => {
  const props = renderPanel();
  fireEvent.click(screen.getByRole("button", { name: /save/i }));
  expect(props.onSave).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: /generate/i }));
  expect(props.onGenerate).toHaveBeenCalledTimes(1);
});

test("dropping a skill on an item card calls onDropSkill with skill name and target", () => {
  const onDropSkill = vi.fn();
  renderPanel({ onDropSkill });
  const card = screen.getByText("Backend Dev").closest(".item-card");
  expect(card).toBeTruthy();
  const dataTransfer = {
    getData: vi.fn().mockReturnValue("Kubernetes"),
    dropEffect: "",
  };
  fireEvent.drop(card as HTMLElement, { dataTransfer });
  expect(onDropSkill).toHaveBeenCalledWith("Kubernetes", {
    kind: "experience",
    item: profile.experience[0],
  } satisfies SelectedItem);
});

test("item card shows drag-over class while dragging over it", () => {
  const onDropSkill = vi.fn();
  renderPanel({ onDropSkill });
  const card = screen.getByText("Backend Dev").closest(".item-card");
  expect(card).toBeTruthy();
  const dataTransfer = { dropEffect: "" };
  fireEvent.dragOver(card as HTMLElement, { dataTransfer });
  expect((card as HTMLElement).className).toContain("drag-over");
  fireEvent.dragLeave(card as HTMLElement);
  expect((card as HTMLElement).className).not.toContain("drag-over");
});

test("dropping without onDropSkill does not throw", () => {
  renderPanel();
  const card = screen.getByText("Backend Dev").closest(".item-card");
  const dataTransfer = {
    getData: vi.fn().mockReturnValue("Kubernetes"),
    dropEffect: "",
  };
  expect(() => {
    fireEvent.drop(card as HTMLElement, { dataTransfer });
  }).not.toThrow();
});

// --- Unified Add section tests ---

test("unified add section shows type selector and defaults to experience form", () => {
  renderPanel();
  expect(screen.getByLabelText(/^type:/i)).toBeTruthy();
  expect(screen.getAllByText(/add experience/i).length).toBeGreaterThan(0);
  expect(screen.queryAllByText(/add education/i)).toHaveLength(0);
  expect(screen.queryAllByText(/add project/i)).toHaveLength(0);
});

test("switching add type to education shows education form only", () => {
  renderPanel();
  fireEvent.change(screen.getByLabelText(/^type:/i), {
    target: { value: "education" },
  });
  expect(screen.getAllByText(/add education/i).length).toBeGreaterThan(0);
  expect(screen.queryAllByText(/add experience/i)).toHaveLength(0);
  expect(screen.queryAllByText(/add project/i)).toHaveLength(0);
});

test("switching add type to project shows project form only", () => {
  renderPanel();
  fireEvent.change(screen.getByLabelText(/^type:/i), {
    target: { value: "project" },
  });
  expect(screen.getAllByText(/add project/i).length).toBeGreaterThan(0);
  expect(screen.queryAllByText(/add experience/i)).toHaveLength(0);
  expect(screen.queryAllByText(/add education/i)).toHaveLength(0);
});

test("submitting education form via unified add calls onAddItem with education kind", () => {
  const props = renderPanel();
  fireEvent.change(screen.getByLabelText(/^type:/i), {
    target: { value: "education" },
  });
  fireEvent.change(screen.getByLabelText(/institution/i), {
    target: { value: "Stanford" },
  });
  fireEvent.change(screen.getByLabelText(/degree/i), {
    target: { value: "PhD" },
  });
  fireEvent.click(screen.getByRole("button", { name: /add education/i }));
  expect(props.onAddItem).toHaveBeenCalledWith(
    "education",
    expect.objectContaining({ institution: "Stanford", degree: "PhD" }),
  );
});

// --- Score badge tests ---

test("experience card shows score badge when experienceScores provided", () => {
  const scores = new Map<number, number>([[10, 80]]);
  renderPanel({
    experienceScores: scores,
    matchResult: { matched: ["Go"], unmatched: [] },
  });
  expect(screen.getByText(/80% match/i)).toBeTruthy();
  const badge = screen.getByText(/80% match/i);
  expect(badge.className).toContain("high");
});

test("score badge not shown on education or project cards", () => {
  const scores = new Map<number, number>([[10, 80]]);
  renderPanel({
    experienceScores: scores,
    matchResult: { matched: ["Go"], unmatched: [] },
  });
  const badges = screen.getAllByText(/% match/i);
  expect(badges).toHaveLength(1);
});

test("score badge not shown when no experienceScores", () => {
  renderPanel({ matchResult: { matched: ["Go"], unmatched: [] } });
  expect(screen.queryByText(/% match/i)).toBeNull();
});

test("score badge uses high class for >=50%", () => {
  const scores = new Map<number, number>([[10, 60]]);
  renderPanel({
    experienceScores: scores,
    matchResult: { matched: ["Go"], unmatched: [] },
  });
  const badge = screen.getByText(/60% match/i);
  expect(badge.className).toContain("high");
});
