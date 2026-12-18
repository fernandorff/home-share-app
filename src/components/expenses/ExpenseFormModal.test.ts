import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// The modal needs session/toast/intl providers and there is no DOM environment here — pin the wiring on the
// source, as ImportCsvModal.test.ts does.
const source = readFileSync(join(process.cwd(), "src/components/expenses/ExpenseFormModal.tsx"), "utf8");

describe("ExpenseFormModal tags created in the form", () => {
  it("forgets tags created in one house when the active house changes", () => {
    const effect = source.match(/useEffect\(\(\) => \{([^}]*)\}, \[activeGroup\?\.id\]\);/);
    expect(effect).not.toBeNull();
    const body = effect![1];
    expect(body).toContain("setCreatedCategories([])");
    expect(body).toContain("setCreatedPlatforms([])");
    expect(body).toContain("setCreatedPayments([])");
  });
});
