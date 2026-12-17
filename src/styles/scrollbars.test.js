import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("shared scrollbar styles", () => {
  const styles = readFileSync("src/styles/scrollbars.css", "utf8");
  const entry = readFileSync("src/index.css", "utf8");

  it("loads native scrollbar styling with a forced-colors fallback", () => {
    expect(entry).toContain('./styles/scrollbars.css');
    expect(styles).toContain("forced-colors: none");
    expect(styles).toContain("scrollbar-gutter: stable");
    expect(styles).toContain("scrollbar-width: thin");
  });

  it("defines both axes and interactive thumb geometry for WebKit", () => {
    expect(styles).toMatch(/width:\s*12px;\s*height:\s*12px/);
    expect(styles).toContain("border: 3px solid");
    expect(styles).toContain("border-radius: 999px");
    expect(styles).toContain("::-webkit-scrollbar-thumb:hover");
    expect(styles).toContain("::-webkit-scrollbar-thumb:active");
  });
});
