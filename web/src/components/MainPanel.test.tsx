import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

afterEach(cleanup);
import { MainPanel } from "./MainPanel";
import type { MatchResult, Profile, SelectedItem } from "../types";

const profile: Profile = {
  id: 1,
  name: "Jane Doe",
  email: "jane@example.com",
  experiences: [
    {
      id: 10,
      profile_id: 1,
      title: "Backend Dev",
      company: "Acme",
      start_date: "2020-01",
      end_date: "2023-01",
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
      field: "CS",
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
    profiles: [profile],
    selected: null,
    matchResult: null,
    onSelectProfile: vi.fn(),
    onProfileFieldChange: vi.fn(),
    onSelectItem: vi.fn(),
    onAddItem: vi.fn(),
    onUpdateItem: vi.fn(),
    onDeleteItem: vi.fn(),
    onToggleInclude: vi.fn(),
    onSave: vi.fn(),
    onExport: vi.fn(),
    ...overrides,
  };
  render(<MainPanel {...props} />);
  return props;
}

test("renders profile name and email inputs plus all item sections", () => {
  renderPanel();
  expect(screen.getByLabelText(/^name/i)).toHaveProperty("value", "Jane Doe");
  expect(screen.getByLabelText(/email/i)).toHaveProperty(
    "value",
    "jane@example.com",
  );
  expect(screen.getByText("Backend Dev")).toBeTruthy();
  expect(screen.getByText("MIT")).toBeTruthy();
  expect(screen.getByText("cv-builder")).toBeTruthy();
  expect(screen.getByRole("button", { name: /save/i })).toBeTruthy();
  expect(screen.getByRole("button", { name: /export/i })).toBeTruthy();
});

test("clicking an item selects it with its kind", () => {
  const props = renderPanel();
  fireEvent.click(screen.getByText("Backend Dev"));
  expect(props.onSelectItem).toHaveBeenCalledWith({
    kind: "experience",
    item: profile.experiences[0],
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
    item: profile.experiences[0],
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
      profiles={[profile]}
      selected={null}
      matchResult={null}
      onSelectProfile={vi.fn()}
      onProfileFieldChange={vi.fn()}
      onSelectItem={vi.fn()}
      onAddItem={vi.fn()}
      onUpdateItem={vi.fn()}
      onDeleteItem={vi.fn()}
      onToggleInclude={vi.fn()}
      onSave={vi.fn()}
      onExport={vi.fn()}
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
      profiles={[profile]}
      selected={null}
      matchResult={matchResult}
      onSelectProfile={vi.fn()}
      onProfileFieldChange={vi.fn()}
      onSelectItem={vi.fn()}
      onAddItem={vi.fn()}
      onUpdateItem={vi.fn()}
      onDeleteItem={vi.fn()}
      onToggleInclude={vi.fn()}
      onSave={vi.fn()}
      onExport={vi.fn()}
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
    expect.objectContaining({ title: "Intern", company: "Globex" }),
  );
});

test("save and export buttons call their handlers", () => {
  const props = renderPanel();
  fireEvent.click(screen.getByRole("button", { name: /save/i }));
  expect(props.onSave).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: /export/i }));
  expect(props.onExport).toHaveBeenCalledTimes(1);
});
