import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// a11y audit 2026-12-18: the toggle's name flipped with its state and never said which item it was for.
describe("Shopping purchased toggle", () => {
  const src = readFileSync(join(process.cwd(), "src/app/(app)/shopping/page.tsx"), "utf8");
  it("is a checkbox named after the item, with the state in aria-checked", () => {
    expect(src).toMatch(/role="checkbox"\s+aria-checked=\{item\.isPurchased\}\s+aria-label=\{t\("purchasedItem", \{ name: item\.name \}\)\}/);
    expect(src).not.toContain("aria-pressed={item.isPurchased}");
  });
});
