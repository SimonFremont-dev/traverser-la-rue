import { expect, test, type Page } from "@playwright/test";

const profile = {
  id: 1,
  name: "Jane",
  family_name: "Doe",
  email: "jane@example.com",
  phone: "",
  experience: [],
  education: [],
  projects: [],
  custom_skills: [],
};

async function mockApi(page: Page) {
  await page.route("**/api/profile", (route) =>
    route.fulfill({ json: profile }),
  );
  await page.route("**/api/profiles/**", (route) =>
    route.fulfill({ json: profile }),
  );
  await page.route("**/api/templates", (route) => {
    if (route.request().method() === "GET") {
      return route.fulfill({
        json: {
          templates: [
            {
              id: 1,
              name: "Standard",
              format: "docx",
              file_path: "x",
              tag_count: 9,
            },
          ],
        },
      });
    }
    return route.fulfill({
      status: 201,
      json: { id: 2, name: "New", format: "docx" },
    });
  });
  await page.route("**/api/resume/generate", async (route) => {
    const body = route.request().postDataJSON();
    expect(body.profile_id).toBe(1);
    return route.fulfill({
      status: 200,
      contentType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      body: Buffer.from("PK\x03\x04fake-docx"),
    });
  });
}

test("generate flow: open modal, pick template, download docx", async ({
  page,
}) => {
  await mockApi(page);
  await page.goto("/");

  await page.getByRole("button", { name: /generate/i }).click();
  const dialog = page.getByRole("dialog", { name: /generate resume/i });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("li", { hasText: "Standard" })).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    dialog.getByRole("button", { name: "Generate" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^resume-1-.*\.docx$/);
});

test("generate flow: html format needs no template", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");

  await page.getByRole("button", { name: /generate/i }).click();
  const dialog = page.getByRole("dialog", { name: /generate resume/i });
  await dialog.getByLabel(/format/i).selectOption("html");

  await page.route("**/api/resume/generate", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body: "<html><body>Jane</body></html>",
    }),
  );

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    dialog.getByRole("button", { name: "Generate" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.html$/);
});
