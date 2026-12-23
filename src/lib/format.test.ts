import { afterEach, describe, expect, it, vi } from "vitest";
import { formatDateTime, formatQty, formatRupiah } from "./format";

describe("format", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("rupiah selalu titik ribuan + spasi, bahasa HP apa pun", () => {
    vi.stubGlobal("navigator", { language: "en-US", languages: ["en-US"] });
    expect(formatRupiah(25000)).toBe("Rp 25.000");
    expect(formatRupiah("1500000")).toBe("Rp 1.500.000");
    expect(formatRupiah(null)).toBe("Rp 0");
    expect(formatRupiah(-5500)).toBe("-Rp 5.500");
  });

  it("qty dan waktu", () => {
    expect(formatQty("48.0000", "pcs")).toBe("48 pcs");
    expect(formatDateTime("2026-12-11T20:40:00Z", "Asia/Makassar")).toBe("12 Des 2026, 04.40");
  });
});
