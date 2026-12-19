import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import HomePage from "./HomePage";

afterEach(cleanup);

// DR-33 (BR-ORG-011): outlet usaha demo yang masanya habis -> BE 403 DEMO_EXPIRED.
vi.mock("../hooks/useProducts", async (orig) => ({
  ...(await orig<typeof import("../hooks/useProducts")>()),
  useProducts: () => ({ products: [], categories: [], loading: false, error: "Outlet sedang tidak menerima pesanan", errorKind: "closed", refetch: vi.fn() }),
}));
vi.mock("../hooks/useBundles", () => ({ useBundles: () => ({ bundles: [] }) }));
vi.mock("../hooks/usePromos", () => ({ usePromos: () => ({ promos: [] }) }));
vi.mock("../hooks/useStoreConfig", () => ({ useStoreConfig: () => ({ config: null, error: null }) }));
vi.mock("../hooks/useTableLabel", () => ({ useTableLabel: () => ({ label: "2", loading: false }) }));

describe("HomePage — masa demo usaha habis", () => {
  test("menampilkan outlet tidak menerima pesanan, tanpa tombol muat ulang", () => {
    render(
      <MemoryRouter initialEntries={["/?table=2&store=1&session=s"]}>
        <HomePage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { name: "Outlet sedang tidak menerima pesanan" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Muat Ulang/ })).not.toBeInTheDocument();
  });
});
