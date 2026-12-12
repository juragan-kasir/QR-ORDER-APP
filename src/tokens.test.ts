import { describe, expect, it } from "vitest";
// @ts-expect-error — Vitest berjalan di Node; tsconfig app tidak memuat tipe Node.
import { readFileSync } from "node:fs";

const css = readFileSync("src/index.css", "utf8");

describe("token warna v2 (UI-02)", () => {
  it("memakai nilai destructive baru untuk terang dan gelap", () => {
    expect(css).toMatch(/--color-destructive:\s*hsl\(0 72% 51%\)/);
    expect(css).toMatch(/--color-destructive:\s*hsl\(0 63% 45%\)/);
  });

  it.each(["success", "warning", "info"])(
    "mendefinisikan --color-%s",
    (name) => {
      expect(css).toMatch(
        new RegExp(`--color-${name}:\\s*hsl\\([\\d.]+ [\\d.]+% [\\d.]+%\\)`),
      );
    },
  );
});
