import { test, expect } from "@playwright/test";

const customer = {
  email: "phase10-customer@example.com",
  password: "Phase10Customer!Test",
};
const agent = {
  email: "phase10-agent@example.com",
  password: "Phase10Agent!Test",
};
const admin = {
  email: "phase10-admin@example.com",
  password: "Phase10Admin!Test",
};

async function login(page: import("@playwright/test").Page, credentials: { email: string; password: string }) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(credentials.email);
  await page.locator("#login-password").fill(credentials.password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("public knowledge base and login navigation", async ({ page }) => {
  await page.goto("/kb");
  await expect(page.getByRole("heading", { name: "How can we help you today?" })).toBeVisible();
  await page.getByRole("link", { name: "Sign in" }).first().click();
  await expect(page.getByRole("heading", { name: "Sign in to your account" })).toBeVisible();
});

test("customer login and protected route enforcement", async ({ page }) => {
  await login(page, customer);
  await expect(page).toHaveURL(/\/customer$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/access-denied$/);
});

test("agent login and protected queue route", async ({ page }) => {
  await login(page, agent);
  await expect(page).toHaveURL(/\/agent$/);
  await page.goto("/agent/queue");
  await expect(page.getByRole("heading", { name: "Ticket queue" })).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/access-denied$/);
});

test("admin login and admin dashboard", async ({ page }) => {
  await login(page, admin);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Operations overview" })).toBeVisible();
});

test("registration route renders", async ({ page }) => {
  await page.goto("/register");
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
});

test("customer creates a ticket, replies, uploads, and downloads", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Mutation workflow runs once on desktop");
  await login(page, customer);
  await expect(page).toHaveURL(/\/customer$/);
  await page.goto("/tickets/new");
  await page.getByLabel("Subject").fill(`E2E ticket ${Date.now()}`);
  await page.getByLabel("Description").fill("End-to-end customer ticket created by Playwright.");
  await page.getByLabel("Category").selectOption({ label: "Account and Login" });
  await page.getByLabel("Priority").selectOption("high");
  await page.getByRole("button", { name: "Submit ticket" }).click();
  await expect(page).toHaveURL(/\/tickets\/\d+$/);
  await page.getByPlaceholder("Write a reply...").fill("Customer public reply");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByText("Customer public reply")).toBeVisible();

  await page.locator('input[type="file"]').setInputFiles({
    name: "e2e-evidence.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("AssistFlow Playwright attachment"),
  });
  await page.getByRole("button", { name: "Upload attachment" }).click();
  await expect(page.getByText(/e2e-evidence\.txt/)).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /e2e-evidence\.txt/ }).click();
  await downloadPromise;
});

test("agent can open queue and update an assigned ticket", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Mutation workflow runs once on desktop");
  await login(page, customer);
  await expect(page).toHaveURL(/\/customer$/);
  await page.goto("/tickets/new");
  await page.getByLabel("Subject").fill(`Agent E2E ${Date.now()}`);
  await page.getByLabel("Description").fill("Ticket for agent workflow.");
  await page.getByLabel("Category").selectOption({ label: "Account and Login" });
  await page.getByRole("button", { name: "Submit ticket" }).click();
  await expect(page).toHaveURL(/\/tickets\/\d+$/);

  await login(page, agent);
  await expect(page).toHaveURL(/\/agent$/);
  await page.goto("/agent/queue");
  await page.getByPlaceholder("Search tickets...").fill("Agent E2E");
  await page.locator(".ticket-table-row").first().click();
  await expect(page.getByRole("heading", { name: /Agent E2E/ })).toBeVisible();

  await page.getByRole("button", { name: "Assign to me" }).click();
  await expect(page.getByText(/Assigned:/)).toBeVisible();
  await page.getByLabel("Status").selectOption("in_progress");
  await page.getByLabel("Priority").selectOption("high");
  await page.getByRole("button", { name: "Update ticket" }).click();
  await expect(page.getByText("Ticket updated.")).toBeVisible();

  await page.locator(".reply-form select").selectOption("public");
  await page.getByPlaceholder("Write a customer-visible response...").fill("Agent public response");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.locator(".conversation .message").filter({ hasText: "Agent public response" })).toBeVisible();

  await page.locator(".reply-form select").selectOption("internal");
  await page.getByPlaceholder("Write a staff-only note...").fill("Agent private note");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("Agent private note")).toBeVisible();

  await login(page, customer);
  await expect(page).toHaveURL(/\/customer$/);
  await page.goto("/tickets");
  await page.getByPlaceholder("Search ticket ID or subject...").fill("Agent E2E");
  await page.locator(".ticket-table-row").first().click();
  await expect(page.locator(".conversation .message").filter({ hasText: "Agent public response" })).toBeVisible();
  await expect(page.locator(".conversation .message").filter({ hasText: "Agent private note" })).not.toBeVisible();
});

test("admin manages categories and Knowledge Base articles", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Mutation workflow runs once on desktop");
  await login(page, admin);
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto("/admin/categories");
  await page.getByLabel("Category name").fill(`E2E Category ${Date.now()}`);
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(page.getByText(/Category created/)).toBeVisible();

  await page.goto("/admin/cms");
  const slug = `e2e-article-${Date.now()}`;
  await page.getByLabel("Title").fill("E2E Article");
  await page.getByLabel("Slug").fill(slug);
  await page.getByLabel("Category").fill("Account and Login");
  await page.getByLabel("Article content").fill("E2E article body");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.locator(".ticket-table").getByText("E2E Article").first()).toBeVisible();

  const draftRow = page.locator(".ticket-table-row").filter({ hasText: "E2E Article" }).filter({ hasText: "Draft" }).first();
  await draftRow.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Article published.")).toBeVisible();
});

test("responsive shell has no horizontal overflow", async ({ page }, testInfo) => {
  await page.setViewportSize(testInfo.project.use.viewport as { width: number; height: number });
  await page.goto("/kb");
  await expect(page.getByRole("heading", { name: "How can we help you today?" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});
