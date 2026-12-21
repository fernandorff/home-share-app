import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// a11y audit 2026-12-18: the avatar is the only name on phones, and aria-label needs a role to be read.
describe("MemberDot name", () => {
  const src = readFileSync(join(process.cwd(), "src/components/ui/Member.tsx"), "utf8");
  it("is an image named after the member", () => {
    expect(src).toMatch(/role="img"\s+title=\{name\}\s+aria-label=\{name\}/);
  });
  it("is not read twice in a chip", () => {
    expect(src).toContain('sm:inline" aria-hidden>{name}</span>');
  });
});
