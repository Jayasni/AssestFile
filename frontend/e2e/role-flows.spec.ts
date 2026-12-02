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

type MockUser = {
  id: number;
  email: string;
  full_name: string;
  role: "customer" | "agent" | "admin";
  is_active: boolean;
};

async function mockRoleAuth(
  page: import("@playwright/test").Page,
  profiles: Array<{ credentials: { email: string; password: string }; user: MockUser; token: string }>,
) {
  const byEmail = new Map(profiles.map((profile) => [profile.credentials.email, profile]));
  const byToken = new Map(profiles.map((profile) => [profile.token, profile.user]));
  // Fallback first: specific mocks registered below take precedence (Playwright last-registered wins).
  await page.route("**/api/v1/**", (route) => {
    const method = route.request().method();
    if (method === "GET") {
      return route.fulfill({
        json: {
          items: [],
          unread_count: 0,
          page: 1,
          limit: 20,
          total: 0,
          total_pages: 0,
          tickets: [],
          users: [],
          categories: [],
          articles: [],
          messages: [],
          history: [],
          attachments: [],
        },
      });
    }
    return route.fulfill({ json: {} });
  });
  await page.route("**/api/v1/auth/login", (route) => {
    const profile = byEmail.get(route.request().postDataJSON().email);
    if (!profile) return route.fulfill({ status: 401, json: { detail: "Invalid credentials" } });
    return route.fulfill({ json: { access_token: profile.token, user: profile.user } });
  });
  await page.route("**/api/v1/auth/me", (route) => {
    const token = route.request().headers().authorization?.replace(/^Bearer /, "");
    const user = token ? byToken.get(token) : undefined;
    return route.fulfill(user ? { json: user } : { status: 401, json: { detail: "Invalid token" } });
  });
  await page.route("**/api/v1/notifications**", (route) => {
    const token = route.request().headers().authorization?.replace(/^Bearer /, "");
    const user = token ? byToken.get(token) : undefined;
    return route.fulfill(
      user
        ? { json: { items: [], unread_count: 0, page: 1, limit: 20, total: 0 } }
        : { status: 401, json: { detail: "Invalid token" } },
    );
  });
}

test("public knowledge base and login navigation", async ({ page }) => {
  await page.goto("/kb");
  await expect(page.getByRole("heading", { name: "How can we help you today?" })).toBeVisible();
  const search = page.getByRole("searchbox", { name: "Search articles" });
  await search.fill("How to Reset Your Password");
  await expect(page.getByRole("link", { name: /How to Reset Your Password/ }).first()).toBeVisible();
  await page.getByRole("button", { name: /Account/ }).first().click();
  await expect(page.getByRole("link", { name: /How to Reset Your Password/ }).first()).toBeVisible();
  await page.getByRole("button", { name: "All topics" }).click();
  await page.getByRole("link", { name: "Sign in" }).first().click();
  await expect(page.getByRole("heading", { name: "Sign in to your account" })).toBeVisible();
});

test("customer login and protected route enforcement", async ({ page }) => {
  await login(page, customer);
  await expect(page).toHaveURL(/\/customer$/);
  await page.goto("/kb");
  await expect(page.getByRole("link", { name: "Workspace", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/access-denied$/);
});

test("agent login and protected queue route", async ({ page }) => {
  await login(page, agent);
  await expect(page).toHaveURL(/\/agent$/);
  await page.goto("/agent/queue");
  await expect(page.getByRole("heading", { name: "Ticket queue" })).toBeVisible();
  await page.goto("/kb");
  await expect(page.getByRole("link", { name: "Workspace", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/access-denied$/);
});

test("admin login and admin dashboard", async ({ page }) => {
  await login(page, admin);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Operations overview" })).toBeVisible();
});

test("role redirects, refresh persistence, and staff navigation use the authenticated role", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Role workflow runs once on desktop");
  const profiles: Array<{ credentials: typeof customer; user: MockUser; token: string }> = [
    { credentials: customer, user: { id: 21, email: customer.email, full_name: "Test Customer", role: "customer", is_active: true }, token: "customer-token" },
    { credentials: agent, user: { id: 22, email: agent.email, full_name: "Test Agent", role: "agent", is_active: true }, token: "agent-token" },
    { credentials: admin, user: { id: 23, email: admin.email, full_name: "Test Admin", role: "admin", is_active: true }, token: "admin-token" },
  ];
  await mockRoleAuth(page, profiles);
  let assignedQueueFilter: string | null = null;
  await page.route((url) => url.pathname === "/api/v1/agent/tickets", (route) => {
    assignedQueueFilter = new URL(route.request().url()).searchParams.get("assigned_to_me");
    return route.fulfill({ json: { items: [], pagination: { page: 1, limit: 20, total: 0, total_pages: 0 } } });
  });

  for (const profile of profiles) {
    await login(page, profile.credentials);
    const home = profile.user.role === "admin" ? "/admin" : `/${profile.user.role}`;
    await expect(page).toHaveURL(new RegExp(`${home.replace("/", "\\/")}$`));
    await expect(page.locator(".profile-pill span")).toHaveText(profile.user.role);
    if (profile.user.role === "customer") {
      await expect(page.getByRole("link", { name: "Create Ticket", exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: "Categories" })).toHaveCount(0);
    } else if (profile.user.role === "agent") {
      await expect(page.getByRole("link", { name: "Ticket Queue" })).toBeVisible();
      await expect(page.getByRole("link", { name: "My Assigned Tickets" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Categories" })).toHaveCount(0);
    } else {
      await expect(page.getByRole("link", { name: "Categories" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Create Ticket" })).toHaveCount(0);
    }

    await page.reload();
    await expect(page.locator(".profile-pill span")).toHaveText(profile.user.role);
    await expect(page).toHaveURL(new RegExp(`${home.replace("/", "\\/")}$`));
    if (profile.user.role === "agent") {
      await page.getByRole("link", { name: "My Assigned Tickets" }).click();
      await expect(page).toHaveURL(/assigned_to_me=true/);
      await expect(page.getByRole("heading", { name: "My assigned tickets" })).toBeVisible();
      await expect.poll(() => assignedQueueFilter).toBe("true");
    }
    if (profile.user.role === "admin") {
      await page.goto("/customer");
      await expect(page).toHaveURL(/\/access-denied$/);
      await page.goto("/admin");
      await page.locator(".signout").click();
      await page.getByRole("dialog").getByRole("button", { name: "Sign out" }).click();
      await expect(page).toHaveURL(/\/login$/);
      await expect.poll(() => page.evaluate(() => localStorage.getItem("assistflow_token"))).toBeNull();
    } else {
      await page.goto("/admin");
      await expect(page).toHaveURL(/\/access-denied$/);
    }
  }
});

test("late session restoration cannot replace a newly authenticated role", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Session race regression runs once on desktop");
  const adminUser: MockUser = { id: 31, email: admin.email, full_name: "Test Admin", role: "admin", is_active: true };
  const oldCustomer: MockUser = { id: 32, email: customer.email, full_name: "Old Customer Session", role: "customer", is_active: true };
  let releaseHydration!: () => void;
  const hydrationGate = new Promise<void>((resolve) => { releaseHydration = resolve; });

  await page.addInitScript(() => localStorage.setItem("assistflow_token", "old-customer-token"));
  await page.route("**/api/v1/auth/me", async (route) => {
    await hydrationGate;
    await route.fulfill({ json: oldCustomer });
  });
  await page.route("**/api/v1/auth/login", (route) =>
    route.fulfill({ json: { access_token: "new-admin-token", user: adminUser } }),
  );
  await page.route("**/api/v1/notifications**", (route) =>
    route.fulfill({ json: { items: [], unread_count: 0, page: 1, limit: 20, total: 0 } }),
  );

  await login(page, admin);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("link", { name: "Categories" })).toBeVisible();
  releaseHydration();
  await expect(page.locator(".profile-pill span")).toHaveText("admin");
  await expect(page).toHaveURL(/\/admin$/);
});

test("registration route renders", async ({ page }) => {
  await page.goto("/register");
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
});

test("admin can create, edit, deactivate, and reactivate a category", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Category mutation workflow runs once on desktop");
  const adminUser: MockUser = { id: 41, email: admin.email, full_name: "Test Admin", role: "admin", is_active: true };
  const profiles = [{ credentials: admin, user: adminUser, token: "category-admin-token" }];
  const categories: Array<{ id: number; name: string; slug: string; description: string | null; is_active: boolean }> = [];
  let nextId = 1;
  await mockRoleAuth(page, profiles);
  await page.route("**/api/v1/admin/categories", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: categories });
    if (route.request().method() === "POST") {
      const payload = route.request().postDataJSON();
      if (categories.some((category) => category.name === payload.name)) {
        return route.fulfill({ status: 409, json: { error: { message: "A category with this name or slug already exists." } } });
      }
      const category = {
        id: nextId++,
        name: payload.name,
        slug: payload.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        description: payload.description,
        is_active: true,
      };
      categories.push(category);
      return route.fulfill({ status: 201, json: category });
    }
    return route.fulfill({ status: 405 });
  });
  await page.route("**/api/v1/admin/categories/*", async (route) => {
    const id = Number(new URL(route.request().url()).pathname.split("/").pop());
    const category = categories.find((item) => item.id === id);
    if (!category) return route.fulfill({ status: 404 });
    Object.assign(category, route.request().postDataJSON());
    return route.fulfill({ json: category });
  });

  await login(page, admin);
  await page.getByRole("link", { name: "Categories" }).click();
  await expect(page.getByText("No ticket categories yet")).toBeVisible();
  await page.getByLabel("Category name").fill("Account Support");
  await page.locator("#category-description").fill("Account access questions");
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(page.getByText("Account Support")).toBeVisible();
  await page.getByLabel("Category name").fill("Account Support");
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(page.getByRole("alert")).toContainText("already exists");

  await page.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Category name").last().fill("Account and Login");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Account and Login")).toBeVisible();

  await page.getByRole("button", { name: "Active" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Deactivate" }).click();
  await expect(page.getByRole("button", { name: "Inactive" })).toBeVisible();
  await page.getByRole("button", { name: "Inactive" }).click();
  await expect(page.getByRole("button", { name: "Active" })).toBeVisible();
});

test("customer category loading, empty, retry, and ticket creation states", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Category loading workflow runs once on desktop");
  const customerUser: MockUser = { id: 51, email: customer.email, full_name: "Test Customer", role: "customer", is_active: true };
  await mockRoleAuth(page, [{ credentials: customer, user: customerUser, token: "category-customer-token" }]);
  let categoryMode: "error" | "empty" | "active" = "error";
  let createdTicketPayload: Record<string, unknown> | null = null;
  await page.route("**/api/v1/categories", (route) => {
    if (categoryMode === "error") {
      return route.fulfill({ status: 503, json: { error: { message: "Category service unavailable" } } });
    }
    return route.fulfill({
      json: categoryMode === "active" ? [{ id: 1, name: "Account and Login" }] : [],
    });
  });
  await page.route((url) => url.pathname === "/api/v1/tickets", (route) => {
    if (route.request().method() !== "POST") return route.fulfill({ status: 405 });
    createdTicketPayload = route.request().postDataJSON();
    return route.fulfill({ status: 201, json: { id: 77 } });
  });
  await login(page, customer);
  await page.goto("/tickets/new");
  await expect(page.getByRole("alert")).toContainText("Active categories could not be loaded.");
  categoryMode = "empty";
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByRole("status")).toContainText("No active ticket categories are available");
  await expect(page.getByRole("button", { name: "Submit ticket" })).toBeDisabled();
  categoryMode = "active";
  await page.getByRole("button", { name: "Refresh categories" }).click();
  await expect(page.getByRole("option", { name: "Account and Login" })).toBeAttached();
  await page.getByLabel("Category").selectOption("1");
  await page.getByLabel("Subject").fill("Category-backed ticket");
  await page.getByLabel("Description").fill("The active category can be selected.");
  await page.getByRole("button", { name: "Submit ticket" }).click();
  await expect(page).toHaveURL(/\/tickets\/77$/);
  expect(createdTicketPayload).toMatchObject({ category_id: 1, subject: "Category-backed ticket" });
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
  await page.getByRole("combobox", { name: "Status", exact: true }).selectOption("in_progress");
  await page.getByRole("combobox", { name: "Priority", exact: true }).selectOption("high");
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
  const articleTitle = `E2E Article ${Date.now()}`;
  const updatedTitle = `${articleTitle} Updated`;
  await page.getByLabel("Title").fill(articleTitle);
  await page.getByLabel("Slug").fill(slug);
  await page.getByLabel("Knowledge Base category").first().fill("Account & Login");
  await page.getByLabel("Summary").fill("A searchable article summary.");
  await page.getByLabel("Meta description").fill("A short search description.");
  await page.getByLabel("Article content (Markdown)").first().fill("E2E article body");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.locator(".ticket-table").getByText(articleTitle).first()).toBeVisible();

  await page.getByLabel("Search", { exact: true }).fill(articleTitle);
  await page.getByLabel("Category", { exact: false }).last().fill("Account & Login");
  const draftRow = page.locator(".ticket-table-row").filter({ hasText: articleTitle }).filter({ hasText: "Draft" }).first();
  await expect(draftRow).toBeVisible();
  await draftRow.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Title", { exact: true }).last().fill(updatedTitle);
  await page.getByLabel("Summary", { exact: true }).last().fill("Updated searchable summary.");
  await page.getByLabel("Article content (Markdown)").last().fill("Updated **Markdown** body.");
  await page.getByLabel("Visibility").last().selectOption("published");
  await page.getByRole("button", { name: "Save article" }).click();
  await expect(page.getByText("Article updated.")).toBeVisible();
  await expect(page.locator(".ticket-table-row").filter({ hasText: updatedTitle }).getByText("Published").first()).toBeVisible();

  await page.goto(`/kb/${slug}`);
  await expect(page.getByRole("heading", { name: updatedTitle })).toBeVisible();
  await expect(page.getByText("Updated Markdown body.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Workspace", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Related articles" })).toBeVisible();

  await page.goto("/admin/cms");
  await page.getByLabel("Search", { exact: true }).fill(updatedTitle);
  await page.getByLabel("Category", { exact: false }).last().fill("Account & Login");
  const publishedRow = page.locator(".ticket-table-row").filter({ hasText: updatedTitle }).filter({ hasText: "Published" }).first();
  await expect(publishedRow).toBeVisible();
  await publishedRow.getByRole("button", { name: "Unpublish" }).click();
  await expect(page.getByText("Article unpublished.")).toBeVisible();
  await expect(page.locator(".ticket-table-row").filter({ hasText: updatedTitle }).filter({ hasText: "Published" })).toHaveCount(0);

  await page.getByLabel("Search", { exact: true }).fill(updatedTitle);
  const draftAgain = page.locator(".ticket-table-row").filter({ hasText: updatedTitle }).filter({ hasText: "Draft" }).first();
  await expect(draftAgain).toBeVisible();
  await draftAgain.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Article deleted.")).toBeVisible();

  await page.goto(`/kb/${slug}`);
  await expect(page.getByText(/could not be found or is no longer published/)).toBeVisible();
});

test("responsive shell has no horizontal overflow", async ({ page }, testInfo) => {
  await page.setViewportSize(testInfo.project.use.viewport as { width: number; height: number });
  await login(page, admin);
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto("/admin/cms");
  await expect(page.getByRole("heading", { name: "Knowledge Base articles" })).toBeVisible();
  let overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);

  await page.goto("/kb");
  await expect(page.getByRole("heading", { name: "How can we help you today?" })).toBeVisible();
  overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
  await page.getByRole("link", { name: /How to Reset Your Password/ }).first().click();
  await expect(page.getByRole("heading", { name: "How to Reset Your Password" })).toBeVisible();
  overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});
