import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// No DOM in this vitest setup: pin the contracts on the source, like the other page-level tests.
// Line endings normalized: a Windows checkout has CRLF, and some checks span lines.
const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8").replace(/\r\n/g, "\n");

describe("startup /api/auth/me failure (not a 401)", () => {
  const session = read("src/lib/session.tsx");
  const layout = read("src/app/(app)/layout.tsx");

  it("session flags the failure, leaving 401 to the api wrapper's redirect", () => {
    expect(session).toContain("loadError: boolean;");
    expect(session).toContain("if (!(e instanceof ApiError && e.status === 401)) setLoadError(true);");
    expect(session).toMatch(/useMemo<SessionValue>\([\s\S]*loadError,[\s\S]*\[me, loading, loadError,/);
  });

  it("layout shows an error state with a retry that calls refresh()", () => {
    const start = layout.indexOf("if (!me) {");
    const block = layout.slice(start, layout.indexOf("return (\n    <>", start));
    expect(start).toBeGreaterThan(-1);
    expect(block).toContain("if (!loadError) return null;");
    expect(block).toContain("<EmptyState");
    expect(block).toContain('title={t("sessionLoadError")}');
    expect(block).toContain("<Button");
    expect(block).toContain('onClick={retry}');
    expect(layout).toContain("await refresh();");
  });
});

describe("house switch clears the previous house's data", () => {
  it("shopping empties its items when the house changes", () => {
    const page = read("src/app/(app)/shopping/page.tsx");
    expect(page).toMatch(/setLoading\(true\);\s*setItems\(\[\]\);[^\n]*\n\s*void load\(\);\s*\}, \[activeGroup\?\.id, load\]\);/);
  });

  it("activity feeds clear on reload and show the load error instead of the empty state", () => {
    const page = read("src/app/(app)/activity/page.tsx");
    expect(page).toMatch(/setLoading\(true\);\s*setData\(null\);/);
    expect(page).toMatch(/setLoading\(true\);\s*setRevisions\(null\);\s*setHasMore\(false\);/);
    expect(page).toContain('if (!data) {\n    return (\n      <Card>\n        <EmptyState title={t("loadError")} icon="↻" />');
    expect(page).toContain(') : !revisions ? (\n        <Card>\n          <EmptyState title={t("loadError")} icon="↻" />');
  });
});
