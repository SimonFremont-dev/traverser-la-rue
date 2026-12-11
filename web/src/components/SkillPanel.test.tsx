import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

afterEach(cleanup);
import { SkillPanel } from "./SkillPanel";
import type { SelectedItem } from "../types";

const selected: SelectedItem = {
  kind: "experience",
  item: {
    id: 10,
    profile_id: 1,
    position: "Backend Dev",
    company: "Acme",
    start_date: "2020-01",
    include_in_export: true,
    skills: [{ id: 100, name: "Go", source: "db" }],
  },
};

const ALL_SKILLS = {
  skills: [
    { name: "Go" },
    { name: "Golang" },
    { name: "Docker" },
    { name: "Kubernetes" },
  ],
};

function stubFetch(handler: (url: string, init?: RequestInit) => unknown) {
  const fetchMock = vi
    .fn()
    .mockImplementation((url: string, init?: RequestInit) =>
      Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: async () => handler(url, init),
        text: async () => JSON.stringify(handler(url, init)),
      }),
    );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test("shows already-linked skills with a remove button and a close button", async () => {
  stubFetch(() => ({ skills: [] }));
  render(
    <SkillPanel
      profileId={1}
      selected={selected}
      onClose={vi.fn()}
      onChanged={vi.fn()}
    />,
  );
  expect(await screen.findByText("Go")).toBeTruthy();
  expect(screen.getByRole("button", { name: /remove/i })).toBeTruthy();
  expect(screen.getByRole("button", { name: /close/i })).toBeTruthy();
  expect(screen.getByLabelText(/search skills/i)).toBeTruthy();
});

test("typing in the search input shows a dropdown with matching skills", async () => {
  stubFetch((url) => {
    if (url.includes("/api/skills")) {
      return ALL_SKILLS;
    }
    return {};
  });
  render(
    <SkillPanel
      profileId={1}
      selected={selected}
      onClose={vi.fn()}
      onChanged={vi.fn()}
    />,
  );
  // Wait for the skills dictionary to load
  await screen.findByText("Docker");

  const searchInput = screen.getByLabelText(/search skills/i);
  fireEvent.change(searchInput, { target: { value: "go" } });

  const dropdown = await screen.findByRole("listbox");
  const options = within(dropdown).getAllByRole("option");
  const names = options.map((opt) => opt.textContent);
  expect(names).toContain("Go");
  expect(names).toContain("Golang");
  expect(names).not.toContain("Docker");
  expect(names).not.toContain("Kubernetes");
});

test("clicking a dropdown item links the skill and clears the search", async () => {
  const fetchMock = stubFetch((url) => {
    if (url.includes("/api/skills")) {
      return ALL_SKILLS;
    }
    return {};
  });
  const onChanged = vi.fn();
  render(
    <SkillPanel
      profileId={1}
      selected={selected}
      onClose={vi.fn()}
      onChanged={onChanged}
    />,
  );
  await screen.findByText("Docker");

  const searchInput = screen.getByLabelText(/search skills/i);
  fireEvent.change(searchInput, { target: { value: "kube" } });

  const dropdown = await screen.findByRole("listbox");
  const option = within(dropdown).getByText("Kubernetes");
  fireEvent.click(option);

  await waitFor(() => {
    const linkCall = fetchMock.mock.calls.find(
      ([url, init]) =>
        url === "/api/profiles/1/experiences/10/skills" &&
        (init as RequestInit).method === "POST",
    );
    expect(linkCall).toBeTruthy();
    expect(JSON.parse(String((linkCall![1] as RequestInit).body))).toEqual(
      expect.objectContaining({ skill_name: "Kubernetes" }),
    );
  });
  expect(onChanged).toHaveBeenCalled();
  // Search input should be cleared after selecting
  expect((searchInput as HTMLInputElement).value).toBe("");
});

test("dropdown does not appear when the query has no matches", async () => {
  stubFetch((url) => {
    if (url.includes("/api/skills")) {
      return ALL_SKILLS;
    }
    return {};
  });
  render(
    <SkillPanel
      profileId={1}
      selected={selected}
      onClose={vi.fn()}
      onChanged={vi.fn()}
    />,
  );
  await screen.findByText("Docker");

  fireEvent.change(screen.getByLabelText(/search skills/i), {
    target: { value: "zzzzz" },
  });
  expect(screen.queryByRole("listbox")).toBeNull();
});

test("clicking add on a db skill in the dictionary links it to the selected item", async () => {
  const fetchMock = stubFetch((url) => {
    if (url.includes("/api/skills")) {
      return { skills: [{ name: "Kubernetes" }] };
    }
    return {};
  });
  const onChanged = vi.fn();
  render(
    <SkillPanel
      profileId={1}
      selected={selected}
      onClose={vi.fn()}
      onChanged={onChanged}
    />,
  );
  const addButton = await screen.findByRole("button", { name: /add/i });
  fireEvent.click(addButton);
  await waitFor(() => {
    const linkCall = fetchMock.mock.calls.find(
      ([url, init]) =>
        url === "/api/profiles/1/experiences/10/skills" &&
        (init as RequestInit).method === "POST",
    );
    expect(linkCall).toBeTruthy();
    expect(
      JSON.parse(
        String(
          (linkCall as unknown[])[1] && (linkCall![1] as RequestInit).body,
        ),
      ),
    ).toEqual(expect.objectContaining({ skill_name: "Kubernetes" }));
  });
  expect(onChanged).toHaveBeenCalled();
});

test("remove unlinks the skill from the selected item", async () => {
  const fetchMock = stubFetch(() => ({ skills: [] }));
  render(
    <SkillPanel
      profileId={1}
      selected={selected}
      onClose={vi.fn()}
      onChanged={vi.fn()}
    />,
  );
  const removeButton = await screen.findByRole("button", { name: /remove/i });
  fireEvent.click(removeButton);
  await waitFor(() => {
    expect(
      fetchMock.mock.calls.some(
        ([url, init]) =>
          url === "/api/profiles/1/experiences/10/skills/100" &&
          (init as RequestInit).method === "DELETE",
      ),
    ).toBe(true);
  });
});

test("creating a custom skill posts to custom-skills and links it", async () => {
  const fetchMock = stubFetch((url, init) => {
    if (url === "/api/skills") {
      return { skills: [] };
    }
    if (url === "/api/profiles/1/custom-skills" && init?.method === "POST") {
      return { id: 55, profile_id: 1, name: "Rust" };
    }
    return {};
  });
  const onChanged = vi.fn();
  render(
    <SkillPanel
      profileId={1}
      selected={selected}
      onClose={vi.fn()}
      onChanged={onChanged}
    />,
  );
  fireEvent.change(screen.getByLabelText(/new custom skill/i), {
    target: { value: "Rust" },
  });
  fireEvent.click(screen.getByRole("button", { name: /create custom skill/i }));
  await waitFor(() => {
    const createCall = fetchMock.mock.calls.find(
      ([url, init]) =>
        url === "/api/profiles/1/custom-skills" &&
        (init as RequestInit).method === "POST",
    );
    expect(createCall).toBeTruthy();
    expect(
      fetchMock.mock.calls.some(
        ([url, init]) =>
          url === "/api/profiles/1/experiences/10/skills" &&
          (init as RequestInit).method === "POST",
      ),
    ).toBe(true);
  });
  expect(onChanged).toHaveBeenCalled();
});
