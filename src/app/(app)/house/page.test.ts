import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// No DOM environment here (see AppChrome.test.ts), so pin the onCreate contract on the source.
const page = readFileSync(join(process.cwd(), "src/app/(app)/house/page.tsx"), "utf8");
const onCreate = page.slice(page.indexOf("async function onCreate"), page.indexOf("async function onJoin"));

describe("create house: a failed refresh after a successful POST", () => {
  it("closes the modal and clears the name right after the POST, outside the refresh", () => {
    const post = onCreate.indexOf('await api.post("/api/groups"');
    const close = onCreate.indexOf("setCreateOpen(false)");
    const refresh = onCreate.indexOf("await refresh()");
    expect(post).toBeGreaterThan(-1);
    expect(close).toBeGreaterThan(post);
    expect(close).toBeLessThan(refresh);
    expect(onCreate.indexOf('setNewName("")')).toBeLessThan(refresh);
  });

  it("reports the refresh failure with its own message, not the create error", () => {
    const afterRefresh = onCreate.slice(onCreate.indexOf("await refresh()"));
    expect(afterRefresh).toContain('t("switchError")');
    expect(afterRefresh).not.toContain('t("createError")');
  });
});
