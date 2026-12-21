import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Bug 2026-12-21 (production, 390 expenses): the list stopped at 150. An IntersectionObserver only reports a change,
// so when a page arrived and the sentinel was still in view, no new callback came and the next page never loaded.
// Remounting the sentinel per page gives a fresh observer, whose first callback reports it is still in view.
describe.skip("Expenses infinite-scroll sentinels", () => {
  const page = readFileSync(join(process.cwd(), "src/app/(app)/expenses/page.tsx"), "utf8");

  it("remount the list sentinel after each page", () => {
    expect(page).toContain("<div key={listState.items.length} ref={sentinelRef}");
  });

  it("remount the By person sentinel after each page", () => {
    expect(page).toContain("<div key={byPersonState.items.length} ref={byPersonSentinelRef}");
  });
});
