import { expect, test } from "@playwright/test";

// Bug 2026-12-21: the expense list stopped after 3 pages (150 of 390) because the infinite-scroll sentinel stayed in
// view and its observer never fired again. 260 expenses = 6 pages of 50; scrolling must reach every one of them.
const run = Date.now().toString(36);
const user = { name: "E2E Scroller", username: `e2e-scroll-${run}`, password: "e2e-password-123" };
const TOTAL = 260;

test("scrolling the expense list loads every page", async ({ page, playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL });
  for (const [path, data] of [["/api/auth/register", user], ["/api/groups", { name: `E2E Scroll ${run}` }]] as const) {
    const res = await api.post(path, { data });
    expect(res.ok(), `${path} → ${res.status()}`).toBe(true);
  }
  const me = (await (await api.get("/api/auth/me")).json()).user;
  for (let i = 1; i <= TOTAL; i++) {
    const date = `2026-${String(1 + (i % 12)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`;
    const res = await api.post("/api/expenses", { data: { description: `Scroll ${i}`, amount: 10, date, payerId: me.id, splitEqually: true } });
    expect(res.ok(), `expense ${i} → ${res.status()}`).toBe(true);
  }
  await api.dispose();

  await page.goto("/auth/login");
  await page.locator("#username").fill(user.username);
  await page.locator("#password").fill(user.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/expenses/);

  // Each list item is rendered once per row (`main ul li`); keep scrolling to the bottom until all pages are in.
  const rows = page.locator("main ul li");
  await expect(rows.first()).toBeAttached();
  await expect
    .poll(async () => {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      return rows.count();
    }, { timeout: 45_000, intervals: [1_200] })
    .toBe(TOTAL);
});
