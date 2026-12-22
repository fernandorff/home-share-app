import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Bug 2026-12-21 (production, 390 expenses): the list stopped at 150. An IntersectionObserver only reports a change,
// so when a page arrived and the sentinel was still in view, no new callback came and the next page never loaded.
// Remounting the sentinel per page gives a fresh observer, whose first callback reports it is still in view.
describe("Expenses infinite-scroll sentinels", () => {
  const page = readFileSync(join(process.cwd(), "src/app/(app)/expenses/page.tsx"), "utf8");

  it("remount the list sentinel after each page", () => {
    expect(page).toContain("<div key={listState.items.length} ref={sentinelRef}");
  });

  it("remount the By person sentinel after each page", () => {
    expect(page).toContain("<div key={byPersonState.items.length} ref={byPersonSentinelRef}");
  });
});

// Bug 2026-12-21: By person puts payers side by side, so a month half loaded in one column looked complete next to the
// server's full-month total (Tatiana, February: 1 of 6 shown under R$ 9,118.55). That view now loads every page.
describe("By person loads every page", () => {
  const page = readFileSync(join(process.cwd(), "src/app/(app)/expenses/page.tsx"), "utf8").replace(/\r\n/g, "\n");

  it("keeps asking for the next page while the view is open, and stops when one fails", () => {
    expect(page).toContain(`if (view === "byPayer" && byPersonState.hasMore && !byPersonState.loadingMore && !byPersonState.initialLoading && !byPersonState.error) loadMoreByPerson();`);
  });
});
