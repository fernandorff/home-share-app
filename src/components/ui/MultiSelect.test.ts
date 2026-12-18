import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("MultiSelect accessibility", () => {
  const src = read("src/components/ui/MultiSelect.tsx");

  it("lets a label name the trigger and reads the selection as its description", () => {
    expect(src).toMatch(/id=\{id\}\s+aria-describedby=\{summaryId\}/);
    expect(src).toContain("<span id={summaryId}");
  });

  it("sends typing in the menu to the search field and ArrowDown back to the items", () => {
    expect(src).toContain("setQuery((q) => q + event.key);");
    expect(src).toContain("searchRef.current?.focus();");
    expect(src).toContain('if (event.key !== "ArrowDown") return;');
  });

  it("is named by its Field label in the expense form", () => {
    const form = read("src/components/expenses/ExpenseFormModal.tsx");
    for (const k of ["category", "platform", "payment"]) {
      expect(form).toContain(`htmlFor={\`\${tagFieldId}-${k}\`}>`);
      expect(form).toContain(`<MultiSelect id={\`\${tagFieldId}-${k}\`}`);
    }
  });
});
