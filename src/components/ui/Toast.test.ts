import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Radix dialogs set aria-hidden on everything outside them except [aria-live] nodes, so a toast region inside #root
// is silenced while a dialog is open. The region lives on <body> and is a live region from the start.
describe("Toast region", () => {
  const src = readFileSync(join(process.cwd(), "src/components/ui/Toast.tsx"), "utf8");

  it("is portaled to the body, outside #root", () => {
    expect(src).toContain('import { createPortal } from "react-dom";');
    expect(src).toMatch(/createPortal\(\s*<div[\s\S]*document\.body\s*\)/);
  });

  it("is a persistent polite live region", () => {
    expect(src).toMatch(/<div\s+role="status"\s+aria-live="polite"/);
  });
});
