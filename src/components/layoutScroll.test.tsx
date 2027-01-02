import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import Layout from "./Layout";
import CartPage from "../pages/CartPage";
import { useCartStore } from "../store/useCartStore";

vi.mock("../hooks/useStoreConfig", () => ({ useStoreConfig: () => ({ config: { storeName: "Warung", storeIsOpen: true }, refetch: vi.fn() }) }));
vi.mock("../hooks/useTableLabel", () => ({ useTableLabel: () => ({ label: "E2", loading: false }) }));
vi.mock("./CartSummary", () => ({ default: () => null }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const QS = "?store=2&table=5";

describe("posisi gulir saat pindah halaman", () => {
  it("halaman baru dibuka dari atas; tombol kembali tidak dipindah", async () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const router = createMemoryRouter(
      [{ path: "/", element: <Layout />, children: [{ index: true, element: <p>menu</p> }, { path: "product/:id", element: <p>detail</p> }] }],
      { initialEntries: [`/${QS}`] },
    );
    render(<RouterProvider router={router} />);
    scrollTo.mockClear();
    await act(() => router.navigate(`/product/5${QS}`));
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    scrollTo.mockClear();
    await act(() => router.navigate(-1));
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("keranjang", () => {
  it("nama menu yang panjang tidak dipotong satu baris, dan tombol hapus menyebut menunya", () => {
    const name = "Nasi Goreng Kampung Spesial Telur Dadar";
    useCartStore.setState({ items: [{ id: "a", productId: "5", name, price: 20000, quantity: 1 }] as never });
    const router = createMemoryRouter([{ path: "/cart", element: <CartPage /> }], { initialEntries: [`/cart${QS}`] });
    render(<RouterProvider router={router} />);
    expect(screen.getByText(name)).not.toHaveClass("truncate");
    expect(screen.getByRole("button", { name: `Hapus ${name}` })).toBeInTheDocument();
  });
});
