import { describe, expect, test } from "vitest";
import { nextOpenLabel } from "./storeHours";

const now = new Date(2026, 11, 23, 22, 0);

describe("nextOpenLabel (FL-09)", () => {
  test("hari ini, besok, dan nama hari", () => {
    expect(nextOpenLabel(new Date(2026, 11, 23, 23, 30).toISOString(), now)).toBe("hari ini 23.30");
    expect(nextOpenLabel(new Date(2026, 11, 24, 10, 0).toISOString(), now)).toBe("besok 10.00");
    expect(nextOpenLabel(new Date(2026, 11, 28, 10, 0).toISOString(), now)).toBe("Senin 10.00");
  });

  test("tanpa jadwal atau tanggal rusak tidak menebak", () => {
    expect(nextOpenLabel(null, now)).toBeNull();
    expect(nextOpenLabel("bukan tanggal", now)).toBeNull();
  });
});
