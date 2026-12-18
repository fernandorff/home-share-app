import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// The desktop "By person" row opens the detail from the keyboard through a real button on the description, so the
// row keeps its table semantics and the ⋯ menu is not nested inside another interactive control.
describe("By person desktop row keyboard access", () => {
  const page = readFileSync(join(process.cwd(), "src/app/(app)/expenses/page.tsx"), "utf8");
  const start = page.indexOf("{mg.items.map((e, i) => {");
  const row = page.slice(start, page.indexOf("</tr>", start));
  const tr = row.slice(row.indexOf("<tr"), row.indexOf(">", row.indexOf("className=", row.indexOf("<tr"))));

  it("keeps the row a table row (no button role, not a tab stop)", () => {
    expect(start).toBeGreaterThan(-1);
    expect(row).toContain("onClick={() => openView(e)}");
    expect(tr).not.toContain('role="button"');
    expect(tr).not.toContain("tabIndex");
  });

  it("opens the detail from a button on the description", () => {
    expect(row).toMatch(/<button\s+type="button"\s+onClick=\{\(ev\) => \{ ev\.stopPropagation\(\); openView\(e\); \}\}/);
    expect(row).toContain("focus-visible:ring-2");
  });
});
