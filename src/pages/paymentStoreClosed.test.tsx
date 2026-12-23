import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PaymentPage from "./PaymentPage";
import { useCartStore } from "../store/useCartStore";
import { useCheckoutStore } from "../store/useCheckoutStore";
import { createCustomerOrder } from "../services/orderService";
import apiClient, { ApiError } from "../services/apiClient";
import type { CartItem } from "../types";

afterEach(cleanup);

vi.mock("../services/orderService", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../services/orderService")>();
  return { ...actual, createCustomerOrder: vi.fn() };
});

vi.mock("../hooks/usePromos", () => ({
  usePromos: () => ({ promos: [], loading: false, error: null, refetch: () => {} }),
}));

vi.mock("../services/apiClient", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../services/apiClient")>();
  return {
    ...actual,
    default: { get: vi.fn(), post: vi.fn() },
  };
});

const mockedCreate = createCustomerOrder as unknown as ReturnType<typeof vi.fn>;
const mockedGet = apiClient.get as unknown as ReturnType<typeof vi.fn>;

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

function seed() {
  useCartStore.setState({ storeId: "1", items: [cartLine()] });
  useCheckoutStore.setState({
    data: { tableNumber: "2", customerName: "Tamu", subtotal: 20000 },
  });
}

function renderPage(storeId: string) {
  return render(
    <MemoryRouter initialEntries={[`/payment?table=2&store=${storeId}&session=s`]}>
      <Routes>
        <Route path="/payment" element={<PaymentPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

const closedStore = { id: 1, store: 1, name: "Seturan", isOpen: false, nextOpenAt: "2030-01-07T03:00:00.000Z" };

function mockStore(store: Record<string, unknown>) {
  mockedGet.mockImplementation((url: string) => {
    if (url === "/order/customer-tax-rate") {
      return Promise.resolve({ data: { message: "ok", data: { rate: 0, serviceChargeRate: null } } });
    }
    if (url === "/location/get-location-public") {
      return Promise.resolve({ data: { success: true, message: "ok", data: [store] } });
    }
    return Promise.resolve({ data: { message: "ok", data: [] } });
  });
}

async function payButton(): Promise<HTMLElement> {
  return screen.findByRole("button", { name: /memuat|bayar sekarang|buat pesanan/i });
}

beforeEach(() => {
  useCartStore.setState({ storeId: null, items: [] });
  useCheckoutStore.setState({ data: null });
  mockedCreate.mockReset();
  mockedGet.mockReset();
  mockedCreate.mockResolvedValue({ id: 1 } as never);
});

describe("PaymentPage — outlet tutup (FL-09)", () => {
  test("tombol mati, jam buka tampil, dan Cek lagi membuka tombol setelah outlet buka", async () => {
    mockStore(closedStore);
    seed();
    renderPage("1");
    expect(await screen.findByText(/outlet sedang tutup, buka lagi senin/i)).toBeTruthy();
    expect(await payButton()).toBeDisabled();

    mockStore({ ...closedStore, isOpen: true, nextOpenAt: null });
    await userEvent.setup().click(screen.getByRole("button", { name: "Cek lagi" }));
    await waitFor(async () => expect(await payButton()).toBeEnabled());
    expect(screen.queryByText(/outlet sedang tutup/i)).toBeNull();
  });

  test("outlet tutup saat memesan: pesan Indonesia, keranjang tetap ada", async () => {
    mockStore({ ...closedStore, id: 2, store: 2, isOpen: true, nextOpenAt: null });
    mockedCreate.mockRejectedValue(
      new ApiError("Store is currently closed", 409, { code: "STORE_CLOSED", data: { nextOpenAt: closedStore.nextOpenAt } }),
    );
    seed();
    renderPage("2");
    const pay = await payButton();
    await waitFor(() => expect(pay).toBeEnabled());
    await userEvent.setup().click(pay);
    expect(await screen.findByText(/outlet baru saja tutup, buka lagi senin/i)).toBeTruthy();
    expect(screen.queryByText(/currently closed/i)).toBeNull();
    expect(useCartStore.getState().items).toHaveLength(1);
  });
});
