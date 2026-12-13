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
import App from "./App";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubApiFetch() {
  const profile = {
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
        start_date: "2020-01",
        include_in_export: true,
        skills: [{ id: 100, name: "Go", source: "db" }],
      },
    ],
    education: [],
    projects: [],
    custom_skills: [],
  };
  return vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation((url: string) => {
      let payload: unknown = [];
      if (url === "/api/profile") {
        payload = profile;
      } else if (url === "/api/profiles/1") {
        payload = profile;
      } else if (url === "/api/skills") {
        payload = { skills: [{ name: "Go" }] };
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: async () => payload,
        text: async () => JSON.stringify(payload),
      });
    }),
  );
}

test("renders the 3-panel layout: job offer left, main center, no skill panel until selection", async () => {
  stubApiFetch();
  const { container } = render(<App />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
    "traverser-la-rue",
  );
  // left + center panels always visible
  expect(screen.getByLabelText(/job offer url/i)).toBeTruthy();
  expect(await screen.findByLabelText(/^name/i)).toBeTruthy();
  expect(screen.getByText("Backend Dev")).toBeTruthy();
  // skill panel hidden until an item is selected
  expect(container.querySelector(".skill-panel")).toBeNull();
});

test("selecting an experience opens the skill panel on the right", async () => {
  stubApiFetch();
  const { container } = render(<App />);
  fireEvent.click(await screen.findByText("Backend Dev"));
  await waitFor(() => {
    expect(container.querySelector(".skill-panel")).not.toBeNull();
  });
  expect(screen.getByLabelText(/search skills/i)).toBeTruthy();
});

test("adding a skill keeps the panel open and updates the linked count", async () => {
  let linked = false;
  const baseProfile = {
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
        start_date: "2020-01",
        include_in_export: true,
        skills: [{ id: 100, name: "Go", source: "db" }],
      },
    ],
    education: [],
    projects: [],
    custom_skills: [],
  };
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      let payload: unknown = [];
      if (url === "/api/profile" || url === "/api/profiles/1") {
        payload = linked
          ? {
              ...baseProfile,
              experience: [
                {
                  ...baseProfile.experience[0],
                  skills: [
                    { id: 100, name: "Go", source: "db" },
                    { id: 101, name: "Docker", source: "db" },
                  ],
                },
              ],
            }
          : baseProfile;
      } else if (url === "/api/skills") {
        payload = { skills: [{ name: "Go" }, { name: "Docker" }] };
      } else if (
        url === "/api/profiles/1/experiences/10/skills" &&
        init?.method === "POST"
      ) {
        linked = true;
        payload = {};
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: async () => payload,
        text: async () => JSON.stringify(payload),
      });
    }),
  );

  const { container } = render(<App />);
  fireEvent.click(await screen.findByText("Backend Dev"));
  await waitFor(() => {
    expect(container.querySelector(".skill-panel")).not.toBeNull();
  });
  expect(screen.getByText(/Linked skills \(1\)/)).toBeTruthy();

  // Type in the search box and pick Docker from the dropdown
  fireEvent.change(screen.getByLabelText(/search skills/i), {
    target: { value: "docker" },
  });
  const dropdown = await screen.findByRole("listbox");
  fireEvent.click(
    Array.from(dropdown.querySelectorAll("button")).find(
      (b) => b.textContent === "Docker",
    ) as HTMLButtonElement,
  );

  // Panel must stay open and the linked count must update to 2
  await waitFor(() => {
    expect(screen.getByText(/Linked skills \(2\)/)).toBeTruthy();
  });
  const panel = container.querySelector(".skill-panel") as HTMLElement;
  expect(panel).not.toBeNull();
  const linkedList = panel.querySelector(".linked-skills") as HTMLElement;
  expect(within(linkedList).getByText("Docker")).toBeTruthy();
});

test("dropping a skill not in the dictionary creates a custom skill and links it", async () => {
  const baseProfile = {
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
        start_date: "2020-01",
        include_in_export: true,
        skills: [] as { id: number; name: string; source: string }[],
      },
    ],
    education: [],
    projects: [],
    custom_skills: [] as { id: number; profile_id: number; name: string }[],
  };
  let customSkillCreated = false;
  let linkedViaCustom = false;
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      let payload: unknown = [];
      const method = init?.method ?? "GET";
      if (url === "/api/profile" || url === "/api/profiles/1") {
        payload = linkedViaCustom
          ? {
              ...baseProfile,
              experience: [
                {
                  ...baseProfile.experience[0],
                  skills: [{ id: 200, name: "Kafka", source: "custom" }],
                },
              ],
              custom_skills: [{ id: 200, profile_id: 1, name: "Kafka" }],
            }
          : baseProfile;
      } else if (
        url === "/api/profiles/1/experiences/10/skills" &&
        method === "POST"
      ) {
        const body = JSON.parse(init?.body as string) as Record<
          string,
          unknown
        >;
        if (body.skill_name === "Kafka" && !body.custom_skill_id) {
          // Simulate dictionary miss
          return Promise.resolve({
            ok: false,
            status: 400,
            statusText: "Bad Request",
            json: async () => ({}),
            text: async () =>
              "failed to resolve skill ID: skill not found in dictionary: Kafka",
          });
        }
        if (body.custom_skill_id === 200) {
          linkedViaCustom = true;
          payload = {};
        }
      } else if (url === "/api/profiles/1/custom-skills" && method === "POST") {
        customSkillCreated = true;
        payload = { id: 200, profile_id: 1, name: "Kafka" };
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: async () => payload,
        text: async () => JSON.stringify(payload),
      });
    }),
  );

  const { container } = render(<App />);
  const card = (await screen.findByText("Backend Dev")).closest(
    ".item-card",
  ) as HTMLElement;
  const dataTransfer = {
    getData: vi.fn().mockReturnValue("Kafka"),
    dropEffect: "",
  };
  fireEvent.drop(card, { dataTransfer });

  await waitFor(() => {
    expect(customSkillCreated).toBe(true);
  });
  await waitFor(() => {
    expect(linkedViaCustom).toBe(true);
  });
  await waitFor(() => {
    const tags = container.querySelectorAll(".skill-tag");
    expect(Array.from(tags).some((t) => t.textContent === "Kafka")).toBe(true);
  });
});

test("dropping a skill that already exists as a custom skill reuses its ID and links it", async () => {
  const baseProfile = {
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
        start_date: "2020-01",
        include_in_export: true,
        skills: [] as { id: number; name: string; source: string }[],
      },
    ],
    education: [],
    projects: [],
    // Kafka already exists as a custom skill (e.g. from detection flow)
    custom_skills: [{ id: 200, profile_id: 1, name: "Kafka" }],
  };
  let linkedViaCustom = false;
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      let payload: unknown = [];
      const method = init?.method ?? "GET";
      if (url === "/api/profile" || url === "/api/profiles/1") {
        payload = linkedViaCustom
          ? {
              ...baseProfile,
              experience: [
                {
                  ...baseProfile.experience[0],
                  skills: [{ id: 200, name: "Kafka", source: "custom" }],
                },
              ],
            }
          : baseProfile;
      } else if (url === "/api/profiles/1/custom-skills" && method === "GET") {
        payload = baseProfile.custom_skills;
      } else if (url === "/api/profiles/1/custom-skills" && method === "POST") {
        // Simulate "skill already exists"
        return Promise.resolve({
          ok: false,
          status: 400,
          statusText: "Bad Request",
          json: async () => ({}),
          text: async () => "skill already exists",
        });
      } else if (
        url === "/api/profiles/1/experiences/10/skills" &&
        method === "POST"
      ) {
        const body = JSON.parse(init?.body as string) as Record<
          string,
          unknown
        >;
        if (body.skill_name === "Kafka" && !body.custom_skill_id) {
          return Promise.resolve({
            ok: false,
            status: 400,
            statusText: "Bad Request",
            json: async () => ({}),
            text: async () =>
              "failed to resolve skill ID: skill not found in dictionary: Kafka",
          });
        }
        if (body.custom_skill_id === 200) {
          linkedViaCustom = true;
          payload = {};
        }
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: async () => payload,
        text: async () => JSON.stringify(payload),
      });
    }),
  );

  const { container } = render(<App />);
  const card = (await screen.findByText("Backend Dev")).closest(
    ".item-card",
  ) as HTMLElement;
  const dataTransfer = {
    getData: vi.fn().mockReturnValue("Kafka"),
    dropEffect: "",
  };
  fireEvent.drop(card, { dataTransfer });

  await waitFor(() => {
    expect(linkedViaCustom).toBe(true);
  });
  await waitFor(() => {
    const tags = container.querySelectorAll(".skill-tag");
    expect(Array.from(tags).some((t) => t.textContent === "Kafka")).toBe(true);
  });
});
