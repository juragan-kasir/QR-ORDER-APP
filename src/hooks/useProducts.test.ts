import { describe, expect, it } from "vitest";
import { ApiError } from "../services/apiClient";
import { menuErrorKind } from "./useProducts";

// DR-33: BE menolak menu outlet usaha demo yang masanya habis dengan 403 DEMO_EXPIRED.
describe("menuErrorKind", () => {
  it("403 DEMO_EXPIRED = outlet tidak menerima pesanan", () => {
    expect(menuErrorKind(new ApiError("Outlet sedang tidak menerima pesanan", 403, { code: "DEMO_EXPIRED" }))).toBe("closed");
  });

  it("403 MODULE_DISABLED (pesan QR dimatikan) juga outlet tidak menerima pesanan", () => {
    expect(menuErrorKind(new ApiError("Outlet sedang tidak menerima pesanan", 403, { code: "MODULE_DISABLED" }))).toBe("closed");
  });

  it("403 OUTLET_CLOSED (usaha ditangguhkan) juga outlet tidak menerima pesanan", () => {
    expect(menuErrorKind(new ApiError("Outlet sedang tidak menerima pesanan", 403, { code: "OUTLET_CLOSED" }))).toBe("closed");
  });

  it("jenis lain tetap seperti sebelumnya", () => {
    expect(menuErrorKind(new ApiError("x", 403, { code: "FORBIDDEN" }))).toBe("other");
    expect(menuErrorKind(new ApiError("x", 404))).toBe("not_found");
    expect(menuErrorKind(new ApiError("x", 0))).toBe("network");
  });
});
