import { describe, expect, it, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Layout from "./Layout";
import { ApiError } from "../services/apiClient";
import { menuErrorKind } from "../hooks/useProducts";
import { readRememberedName, rememberName } from "../utils/rememberedName";

describe("layar ramah pelanggan", () => {
  beforeEach(() => localStorage.clear());

  it("link tanpa meja/outlet meminta scan ulang QR, tanpa nama parameter teknis", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<div>menu</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByRole("heading", { name: "Scan ulang QR di meja" })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\?table=|store=/);
  });

  it("galat menu dipetakan ke jenis yang bisa dijelaskan ke pelanggan", () => {
    expect(menuErrorKind(new ApiError("Store not found", 404))).toBe("not_found");
    expect(menuErrorKind(new ApiError("Network", 0))).toBe("network");
    expect(menuErrorKind(new ApiError("Boom", 500))).toBe("other");
    expect(menuErrorKind(new Error("x"))).toBe("other");
  });

  it("nama pemesan diingat untuk kunjungan berikutnya", () => {
    expect(readRememberedName()).toBe("");
    rememberName("  Rina ");
    expect(readRememberedName()).toBe("Rina");
    rememberName("");
    expect(readRememberedName()).toBe("");
  });
});
