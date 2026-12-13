import { describe, expect, it } from "vitest";
// @ts-expect-error — Vitest berjalan di Node; tsconfig app tidak memuat tipe Node.
import { readFileSync } from "node:fs";

const css = readFileSync("src/index.css", "utf8");

type Hsl = [number, number, number];
type Rgb = [number, number, number];

function blockBody(selector: string): string {
  const at = css.indexOf(selector);
  if (at < 0) throw new Error(`blok ${selector} tidak ada di index.css`);
  const open = css.indexOf("{", at);
  const close = css.indexOf("}", open);
  return css.slice(open + 1, close);
}

function hslToken(body: string, name: string): Hsl {
  const re = new RegExp(`--color-${name}:\\s*hsl\\(\\s*([\\d.]+)\\s+([\\d.]+)%\\s+([\\d.]+)%\\s*\\)`);
  const m = body.match(re);
  if (!m) throw new Error(`--color-${name} hsl tidak ada`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function hexToken(body: string, name: string): Rgb {
  const re = new RegExp(`--color-${name}:\\s*#([0-9a-fA-F]{6})`);
  const m = body.match(re);
  if (!m) throw new Error(`--color-${name} hex tidak ada`);
  const h = m[1]!;
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ];
}

function hslToRgb([h, s, l]: Hsl): Rgb {
  h /= 360;
  s /= 100;
  l /= 100;
  if (s === 0) return [l, l, l];
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hue2rgb(p, q, h + 1 / 3), hue2rgb(p, q, h), hue2rgb(p, q, h - 1 / 3)];
}

function luminance(rgb: Rgb): number {
  const f = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
}

function contrastRgb(a: Rgb, b: Rgb): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// tint token 10% di atas kartu (badge bg-<status>/10 text-<status>).
function tintOverCard(token: Hsl, card: Rgb, amount = 0.1): Rgb {
  const t = hslToRgb(token);
  return [
    t[0] * amount + card[0] * (1 - amount),
    t[1] * amount + card[1] * (1 - amount),
    t[2] * amount + card[2] * (1 - amount),
  ];
}

const light = blockBody("@theme");
const dark = blockBody(".dark {");
const statuses = ["destructive", "success", "warning", "info"] as const;

describe("token warna v2 (UI-02 + E-26 kontras AA)", () => {
  for (const [themeName, body] of [
    ["terang", light],
    ["gelap", dark],
  ] as const) {
    it(`${themeName}: 4 token status + foreground ada`, () => {
      for (const name of statuses) {
        expect(() => hslToken(body, name), `--color-${name}`).not.toThrow();
        expect(() => hslToken(body, `${name}-foreground`), `--color-${name}-foreground`).not.toThrow();
      }
      expect(() => hexToken(body, "card"), "--color-card").not.toThrow();
    });

    for (const name of statuses) {
      it(`${themeName}: ${name} ≥ 4.5:1 di kartu, tint 10%, dan foreground solid`, () => {
        const tok = hslToken(body, name);
        const fg = hslToken(body, `${name}-foreground`);
        const card = hexToken(body, "card");
        const onCard = contrastRgb(hslToRgb(tok), card);
        const onTint = contrastRgb(hslToRgb(tok), tintOverCard(tok, card));
        const fgOnSolid = contrastRgb(hslToRgb(fg), hslToRgb(tok));
        expect(onCard, `${name} di kartu = ${onCard.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
        expect(onTint, `${name} di tint 10% = ${onTint.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
        expect(fgOnSolid, `foreground di solid = ${fgOnSolid.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});
