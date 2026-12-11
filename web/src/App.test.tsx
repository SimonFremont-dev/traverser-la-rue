import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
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
    experiences: [
      {
        id: 10,
        profile_id: 1,
        title: "Backend Dev",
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
