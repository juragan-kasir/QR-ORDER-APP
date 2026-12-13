import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PaymentPage from "./PaymentPage";
import { useCartStore } from "../store/useCartStore";
import { useCheckoutStore } from "../store/useCheckoutStore";
import { createCustomerOrder } from "../services/orderService";
import { ApiError } from "../services/apiClient";
import type { CartItem } from "../types";

afterEach(cleanup);

vi.mock("../services/orderService", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../services/orderService")>();
  return { ...actual, createCustomerOrder: vi.fn() };
});
vi.mock("../hooks/useTableLabel", () => ({
  useTableLabel: () => ({ label: null, loading: false, error: null }),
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

const NETWORK_COPY =
  "Koneksi terputus. Pesananmu belum pasti terkirim. Tekan Buat Pesanan lagi, tidak akan dobel.";

const mockedCreate = createCustomerOrder as unknown as ReturnType<typeof vi.fn>;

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
    data: { tableNumber: "2", customerName: "Tamu", subtotal: 20000 },
  });
  return render(
    <MemoryRouter initialEntries={["/payment?table=2&store=1&session=s"]}>
      <Routes>
        <Route path="/payment" element={<PaymentPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("E-40 kegagalan jaringan saat Buat Pesanan", () => {
  test("menampilkan pesan Indonesia yang menjelaskan retry tidak dobel", async () => {
    mockedCreate.mockReset();
    mockedCreate.mockRejectedValueOnce(new ApiError("Network Error", 0));
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /buat pesanan/i }));

    expect(await screen.findByText(NETWORK_COPY)).toBeInTheDocument();
    expect(screen.queryByText(/Network Error/)).not.toBeInTheDocument();
    expect(screen.queryByText(/axios/i)).not.toBeInTheDocument();
  });

  test("teks transport mentah dari axios tidak pernah tampil", async () => {
    mockedCreate.mockReset();
    mockedCreate.mockRejectedValueOnce(new ApiError("Failed to fetch", 0));
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /buat pesanan/i }));

    expect(await screen.findByText(NETWORK_COPY)).toBeInTheDocument();
    expect(screen.queryByText(/Failed to fetch/)).not.toBeInTheDocument();
  });
});
