import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// No DOM environment here (see AppChrome.test.ts), so pin the error-handling contracts on the source.
const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("house switch failures show a toast instead of an unhandled rejection", () => {
  it("AppChrome house selector catches a failed switch", () => {
    const chrome = read("src/components/app/AppChrome.tsx");
    expect(chrome).not.toContain("void switchGroup(g.id)");
    expect(chrome).toMatch(/switchGroup\(g\.id\)\.catch\(\(err\) => toast\(apiErr\(err, th\("switchError"\)\), "error"\)\)/);
  });

  it("MobileNavDrawer pickGroup catches a failed switch", () => {
    const drawer = read("src/components/app/MobileNavDrawer.tsx");
    const pick = drawer.slice(drawer.indexOf("async function pickGroup"), drawer.indexOf("const title ="));
    expect(pick).toMatch(/catch \(err\) \{\s*toast\(apiErr\(err, th\("switchError"\)\), "error"\);/);
  });
});

describe("a failed load after a house switch does not show the previous house's data", () => {
  it("useFetch clears the data before it asks for the new house's", () => {
    const hook = read("src/lib/use-fetch.ts");
    expect(hook).toMatch(/if \(!enabled\) return;\s*setData\(null\);[^\n]*\s*reload\(\);/);
  });

  it("the catalogs then say the load failed, not that the list is empty", () => {
    expect(read("src/components/app/TagManager.tsx")).toContain('{t(data ? "emptyHint" : "loadError")}');
  });
});
