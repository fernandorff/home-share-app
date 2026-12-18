import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

// a11y audit 2026-12-18: every screen had the same tab title and a route change was silent.
describe("Route changes", () => {
  it("give each page its own title", () => {
    const header = read("src/components/ui/PageHeader.tsx");
    expect(header).toContain("document.title = `${name} · Home Share`;");
    expect(header).toContain("<h1 tabIndex={-1}");
  });

  it("move focus to the new page's heading, except on first load", () => {
    const main = read("src/vite/main.tsx");
    expect(main).toContain("if (first.current) { first.current = false; return; }");
    expect(main).toContain('document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true })');
  });
});
