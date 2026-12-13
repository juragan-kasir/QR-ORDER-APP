import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PaymentPage from "./PaymentPage";
import { useCartStore } from "../store/useCartStore";
import { useCheckoutStore } from "../store/useCheckoutStore";
import type { CartItem } from "../types";

afterEach(cleanup);

vi.mock("../hooks/useTableLabel", () => ({
  useTableLabel: () => ({ label: "E1", loading: false, error: null }),
}));
vi.mock("../hooks/useStoreConfig", () => ({
  useStoreConfig: () => ({
    config: { taxRate: 0, serviceChargeRate: 0, storeName: "Toko", status: "ok" },
    loading: false,
    error: null,
    refetch: () => {},
  }),
}));
vi.mock("../hooks/usePromos", () => ({
  usePromos: () => ({ promos: [], loading: false, error: null, refetch: () => {} }),
}));

function cartLine(): CartItem {
  return {
    id: "5",
    name: "Kopi",
    description: "",
    basePrice: 20000,
    price: 20000,
    image: "",
    category: "Minuman",
    quantity: 1,
    totalPrice: 20000,
  };
}

function renderPage() {
  useCartStore.setState({ storeId: "1", items: [cartLine()] });
  useCheckoutStore.setState({
    data: { tableNumber: "7", customerName: "Tamu", subtotal: 20000 },
  });
  return render(
    <MemoryRouter initialEntries={["/payment?table=7&store=1&session=s"]}>
      <Routes>
        <Route path="/payment" element={<PaymentPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("E-38 nama meja di ringkasan pembayaran", () => {
  test("menampilkan nama meja dari customer-table, bukan id", () => {
    renderPage();
    expect(screen.getByText("E1")).toBeInTheDocument();
    expect(screen.queryByText("7")).not.toBeInTheDocument();
  });
});
