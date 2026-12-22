import { expect, test } from "@playwright/test";

// 260 expenses = 6 pages of 50. The list reaches every one of them by scrolling, and By person loads them all by
// itself, asking once (not in a loop) for a page that fails.
const run = Date.now().toString(36);
const user = { name: "E2E Scroller", username: `e2e-scroll-${run}`, password: "e2e-password-123" };
const TOTAL = 260;
// Dates go by month = 1 + i % 12, day = 1 + i % 28: only i = 84, 168 and 252 fall on 1 January, the last page.
const OLDEST = 84;

test("the expense list and By person load every page", async ({ page, playwright, baseURL }) => {
  test.setTimeout(120_000); // 260 expenses are created first, and the default is 30 s for the whole test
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

  // By person's own feed is the one that asks for payer totals.
  const byPersonPage2 = (url: URL) => url.searchParams.get("includePayerTotals") === "true" && url.searchParams.get("page") === "2";
  let asked = 0;
  await page.route(byPersonPage2, (route) => { asked++; return route.abort(); });
  await page.getByRole("button", { name: "By person" }).click();
  await expect.poll(() => asked).toBeGreaterThan(0);
  await page.waitForTimeout(2_000);
  expect(asked, "a failed page must not be retried in a loop").toBeLessThanOrEqual(2); // the scroll sentinel may ask once too

  await page.unroute(byPersonPage2);
  await page.reload();
  await page.getByRole("button", { name: "By person" }).click();
  await expect(page.getByText(`Scroll ${OLDEST}`, { exact: true }).last()).toBeAttached({ timeout: 30_000 });
});
