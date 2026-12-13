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
import type { Experience, SelectedItem } from "../types";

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
  const fetchMock = stubFetch((url) => {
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
  // Wait for the skills to load
  await waitFor(() =>
    expect(
      fetchMock.mock.calls.some(([url]) => url.includes("/api/skills")),
    ).toBe(true),
  );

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
  await waitFor(() =>
    expect(
      fetchMock.mock.calls.some(([url]) => url.includes("/api/skills")),
    ).toBe(true),
  );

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

test("dropdown shows only the custom-skill option when the query has no matches", async () => {
  const fetchMock = stubFetch((url) => {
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
  await waitFor(() =>
    expect(
      fetchMock.mock.calls.some(([url]) => url.includes("/api/skills")),
    ).toBe(true),
  );

  fireEvent.change(screen.getByLabelText(/search skills/i), {
    target: { value: "zzzzz" },
  });
  const dropdown = await screen.findByRole("listbox");
  const options = within(dropdown).getAllByRole("option");
  expect(options).toHaveLength(1);
  expect(options[0].textContent).toContain("zzzzz");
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
          url.startsWith("/api/profiles/1/experiences/10/skills/100") &&
          (init as RequestInit).method === "DELETE",
      ),
    ).toBe(true);
  });
});

test("selecting the custom-skill option in the dropdown creates and links it", async () => {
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
  await waitFor(() =>
    expect(
      fetchMock.mock.calls.some(([url]) => url.includes("/api/skills")),
    ).toBe(true),
  );

  const searchInput = screen.getByLabelText(/search skills/i);
  fireEvent.change(searchInput, { target: { value: "Rust" } });

  const dropdown = await screen.findByRole("listbox");
  const customOption = within(dropdown).getByText(/create custom skill/i);
  fireEvent.click(customOption);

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
  // Search input should be cleared after selecting
  expect((searchInput as HTMLInputElement).value).toBe("");
});

test("removing a custom skill passes source=custom to the unlink API", async () => {
  const fetchMock = vi.fn().mockImplementation((url: string) => {
    if (url === "/api/skills") {
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: async () => ({ skills: [] }),
        text: async () => "{}",
      });
    }
    return Promise.resolve({
      ok: true,
      status: 204,
      statusText: "No Content",
      json: async () => ({}),
      text: async () => "",
    });
  });
  vi.stubGlobal("fetch", fetchMock);

  const selected: SelectedItem = {
    kind: "experience",
    item: {
      id: 10,
      profile_id: 1,
      position: "Dev",
      company: "Acme",
      include_in_export: true,
      skills: [{ id: 200, name: "Kafka", source: "custom" }],
    } as Experience,
  };
  render(
    <SkillPanel
      profileId={1}
      selected={selected}
      onClose={() => {}}
      onChanged={() => {}}
    />,
  );
  const removeBtn = await screen.findByRole("button", { name: /remove/i });
  fireEvent.click(removeBtn);
  await waitFor(() => {
    const deleteCall = fetchMock.mock.calls.find(
      ([, init]) => (init as RequestInit | undefined)?.method === "DELETE",
    );
    expect(deleteCall).toBeTruthy();
    expect(deleteCall![0]).toContain("source=custom");
  });
  vi.unstubAllGlobals();
});
