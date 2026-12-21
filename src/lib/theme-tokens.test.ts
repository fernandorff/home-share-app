import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { THEMES } from "@/lib/theme";

// Spec 011 (criterion 3): a theme preview is a `[data-theme]` wrapper, so both palettes must be declared for any
// element — the default one too, or a default preview inside a bolitas page inherits the bolitas values.
const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const css = read("src/app/globals.css");
const extraThemes = THEMES.filter((theme) => theme !== "default");

/** Body of the first rule whose selector is exactly `selector` (or the @theme block), comments stripped. */
function block(selector: string): string {
  const start = css.indexOf(`\n${selector} {`);
  expect(start, `${selector} block`).toBeGreaterThan(-1);
  return css.slice(start, css.indexOf("\n}", start)).replace(/\/\*[\s\S]*?\*\//g, "");
}

/** Custom properties of the first rule whose selector is exactly `selector` (or the @theme block). */
function tokens(selector: string): Map<string, string> {
  return new Map([...block(selector).matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

describe("theme tokens on any element (spec 011, criterion 3)", () => {
  const theme = tokens("@theme");
  const fallback = tokens('[data-theme="default"]');

  it("scopes every theme selector to the attribute alone, not to <html>", () => {
    expect(css).not.toContain("html[data-theme");
  });

  it.each(extraThemes)("re-declares every token the %s theme overrides, so a default preview never inherits it", (name) => {
    expect([...tokens(`[data-theme="${name}"]`).keys()].filter((token) => !fallback.has(token))).toEqual([]);
  });

  it.each(extraThemes)("the %s theme re-skins the two hardcoded textures (paper grain, skeleton shimmer)", (name) => {
    expect(block(`[data-theme="${name}"] .paper-grain`)).toContain("repeating-linear-gradient");
    expect(block(`[data-theme="${name}"] .skeleton`)).toContain("var(--color-panel)");
  });

  it("re-declares them with the exact @theme values (no drift between the two copies)", () => {
    for (const [name, value] of fallback) expect(`${name}: ${value}`).toBe(`${name}: ${theme.get(name)}`);
  });
});

describe("the dark night theme", () => {
  it("asks the browser for dark native controls (date pickers, selects, scrollbars)", () => {
    expect(block('[data-theme="night"]')).toMatch(/color-scheme:\s*dark;/);
    expect(block('[data-theme="clarity"]')).toMatch(/color-scheme:\s*light;/);
  });

  it("darkens the modal and drawer scrim (bg-ink/40 would be a cream veil with a light ink)", () => {
    expect(block('[data-theme="night"] .bg-ink\\/40')).toMatch(/background-color:\s*rgb\(/);
  });

  it("keeps the danger button red (the stamp is amber here), with dark text on it", () => {
    expect(block('[data-theme="night"] .bg-stamp-text.border-stamp-text')).toContain("var(--color-debt)");
  });

  it("rings member avatars so the dark ones do not vanish on the dark page", () => {
    expect(block('[data-theme="night"] .border-ink\\/10')).toContain("border-color");
  });
});

describe("theme wiring", () => {
  // The inline script in index.html applies the cookie before the bundle loads (no flash of the default theme).
  const script = /<script>\s*(\(function\(\)\{var m=\/\(\?:\^\|; \)homeshare_theme[\s\S]*?)<\/script>/.exec(read("index.html"))?.[1];

  function themeFromCookie(cookie: string): string {
    const documentElement = { dataset: { theme: "default" } };
    new Function("document", script!)({ cookie, documentElement });
    return documentElement.dataset.theme;
  }

  it.each(THEMES)("index.html applies the %s theme from the cookie", (name) => {
    expect(themeFromCookie(`a=1; homeshare_theme=${name}`)).toBe(name);
  });

  it("index.html ignores an unknown theme id", () => {
    expect(themeFromCookie("homeshare_theme=evil")).toBe("default");
  });

  it.each(["en", "pt", "es", "fr"])("every theme has a label in %s", (locale) => {
    const labels = JSON.parse(read(`src/messages/${locale}.json`)).Theme;
    for (const name of THEMES) expect(labels[name], `${locale} Theme.${name}`).toEqual(expect.any(String));
  });
});
