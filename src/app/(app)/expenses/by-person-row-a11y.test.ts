import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// The desktop "By person" table row must open the detail from the keyboard, like the list view's ExpenseRow.
describe("By person desktop row keyboard access", () => {
  const page = readFileSync(join(process.cwd(), "src/app/(app)/expenses/page.tsx"), "utf8");
  const start = page.indexOf("{mg.items.map((e, i) => {");
  const row = page.slice(start, page.indexOf("</tr>", start));

  it("is focusable and announced as a button", () => {
    expect(start).toBeGreaterThan(-1);
    expect(row).toContain("onClick={() => openView(e)}");
    expect(row).toContain('role="button"');
    expect(row).toContain("tabIndex={0}");
    expect(row).toContain("aria-label={e.description}");
    expect(row).toContain("focus-visible:ring-2");
  });

  it("opens the detail on Enter or Space, ignoring keys from the row menu", () => {
    expect(row).toContain("onKeyDown={(ev) => {");
    expect(row).toContain("if (ev.target !== ev.currentTarget) return;");
    expect(row).toContain('if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); openView(e); }');
  });
});
