import { expect, test, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";

const profile = {
  id: 1,
  name: "Jane",
  family_name: "Doe",
  email: "jane@example.com",
  phone: "+33 6 12 34 56 78",
  experience: [
    {
      id: 10,
      profile_id: 1,
      position: "Backend Dev",
      company: "Acme",
      start_date: "2020-01",
      end_date: "",
      include_in_export: true,
      skills: [{ id: 100, name: "Go", source: "db" }],
    },
  ],
  education: [],
  projects: [],
  custom_skills: [],
};

/** Mocks the whole Go API so e2e tests need no backend or database. */
async function mockApi(page: Page, { withProfile = true } = {}) {
  await page.route("**/api/profile", (route) => {
    if (route.request().method() === "GET" && !withProfile) {
      return route.fulfill({
        status: 404,
        contentType: "text/plain",
        body: "no profile yet",
      });
    }
    return route.fulfill({ json: profile });
  });
  await page.route("**/api/profiles/**", (route) =>
    route.fulfill({ json: profile }),
  );
  await page.route("**/api/extract-keywords", (route) =>
    route.fulfill({ json: { keywords: ["Go", "Docker", "Kubernetes"] } }),
  );
  await page.route("**/api/match", (route) =>
    route.fulfill({
      json: { matched: ["Go"], unmatched: ["Docker", "Kubernetes"] },
    }),
  );
  await page.route("**/api/skills**", (route) =>
    route.fulfill({ json: { skills: [{ name: "Go" }, { name: "Docker" }] } }),
  );
}

test("shows the creation form when no profile exists, then creates one", async ({
  page,
}) => {
  await mockApi(page, { withProfile: false });
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Create your profile" }),
  ).toBeVisible();

  await page.locator("#new-profile-name").fill("Jane");
  await page.locator("#new-profile-email").fill("jane@example.com");
  await page.getByRole("button", { name: "Create Profile" }).click();

  await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
  await expect(page.locator("#profile-name")).toHaveValue("Jane");
  await expect(page.getByRole("alert")).toContainText(
    'Profile "Jane" created!',
  );
});

test("extracts keywords from a pasted job offer and matches them", async ({
  page,
}) => {
  await mockApi(page);
  await page.goto("/");
  await expect(page.locator("#profile-name")).toHaveValue("Jane");

  await page
    .locator("#offer-text")
    .fill("We are looking for a Go backend developer with Docker experience.");
  await page.getByRole("button", { name: "Load", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("3 keywords extracted!");

  await page.getByRole("button", { name: "Match" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Matched 1 of 3 keywords!",
  );
  await expect(page.locator(".match-results .matched-title")).toHaveText(
    "Matched (1):",
  );
  await expect(page.locator(".tag-matched")).toHaveCount(1);
  await expect(page.locator(".tag-matched")).toHaveText("Go");
  await expect(page.locator(".unmatched-title")).toHaveText("Unmatched (2):");
  await expect(page.locator(".tag-unmatched")).toHaveCount(2);
});

test("opens the skill panel when an experience is selected", async ({
  page,
}) => {
  await mockApi(page);
  await page.goto("/");
  await expect(page.locator("#profile-name")).toHaveValue("Jane");

  await page.locator(".item-card", { hasText: "Backend Dev" }).click();

  await expect(
    page.getByRole("heading", { name: "Skills", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".skill-panel")).toContainText("Linked skills (1)");
});

test("main view has no accessibility violations", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");
  await expect(page.locator("#profile-name")).toHaveValue("Jane");

  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("creation form has no accessibility violations", async ({ page }) => {
  await mockApi(page, { withProfile: false });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Create your profile" }),
  ).toBeVisible();

  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("header matches the visual snapshot", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");
  await expect(page.locator("#profile-name")).toHaveValue("Jane");

  await expect(page.locator("header")).toHaveScreenshot("header.png", {
    maxDiffPixelRatio: 0.05,
  });
});
