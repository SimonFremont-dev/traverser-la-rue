import { render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import App from "./App";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("renders the app title and step 1", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ ok: true, json: async () => [] }),
  );
  render(<App />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
    "traverser-la-rue",
  );
  expect(
    screen.getByRole("heading", { name: /Step 1: Load Job Offer/i }),
  ).toBeTruthy();
});
