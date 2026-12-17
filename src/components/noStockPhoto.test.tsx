import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import MenuCard from "./MenuCard";
import BundleCard from "./BundleCard";
import ProductQuickPreview from "./ProductQuickPreview";
import { mapBackendProductToFrontend } from "../services/productService";
import { bundleToCartProduct } from "../utils/bundleToProduct";
import type { Bundle, Product } from "../types";

afterEach(cleanup);

const productWithoutPhoto: Product = {
  id: "1",
  name: "Nasi Goreng",
  description: "Enak",
  price: 20000,
  image: null,
  images: [],
  category: "Makanan",
  rating: 0,
  reviewsCount: 0,
  isBestSeller: false,
  isPromo: false,
  isVegetarian: false,
  estimatedTime: 15,
  stock: 10,
  storeId: "1",
  ingredients: [],
};

const bundleWithoutPhoto: Bundle = {
  id: "7",
  name: "Paket Hemat",
  sku: "PKT-7",
  description: "Hemat",
  image: null,
  bundlePrice: 30000,
  originalPrice: 40000,
  discountAmount: 10000,
  discountPercentage: 25,
  minQuantity: 1,
  maxQuantity: null,
  isAvailable: true,
  status: "active",
  validFrom: "",
  validUntil: "",
  items: [
    {
      id: "11",
      bundleId: "7",
      productId: "1",
      productName: "Nasi Goreng",
      productImage: "",
      quantity: 1,
      unitPrice: 20000,
      isOptional: false,
    },
  ],
};

function expectNeutralTile(container: HTMLElement, initial: string, icon: string) {
  const imageSources = Array.from(container.querySelectorAll("img")).map(
    (img) => img.getAttribute("src") ?? "",
  );
  expect(imageSources.some((src) => src.toLowerCase().includes("unsplash"))).toBe(false);
  const tile = screen.getByTestId("product-image-fallback");
  expect(tile).toHaveAttribute("aria-hidden", "true");
  expect(tile.textContent).toContain(icon);
  expect(tile.textContent).toContain(initial);
}

describe("produk tanpa foto", () => {
  test("mapper produk tidak memakai URL Unsplash", () => {
    const raw = {
      id: 5,
      nameProduct: "Nasi Goreng",
      sku: "NG-5",
      image: null,
      images: null,
      barcode: null,
      brand: null,
      category: 1,
      description: null,
      price: 20000,
      costPrice: 10000,
      isOption: false,
      options: [],
      hasModifiers: false,
      modifiers: [],
      stock: 10,
      minStock: 0,
      unit: "pcs",
      baseUnit: "pcs",
      conversionFactor: 1,
      status: "active",
      isAvailable: true,
      point: 0,
      redeemPoints: 0,
      tax: null,
      priceTiers: [],
      currencyId: null,
      currencyCode: null,
      createdBy: null,
      modifiedBy: null,
      tipeProduk: "makanan",
      hppPerPorsi: 0,
      foodCostPersen: 0,
      marginPersen: 0,
      isAvailableHariIni: true,
      composition: [],
      estimationTime: 15,
      createdAt: "",
      updatedAt: "",
      deletedAt: null,
      categoryData: { name: "Makanan" },
    };
    const product = mapBackendProductToFrontend(
      raw as unknown as Parameters<typeof mapBackendProductToFrontend>[0],
      "1",
    );
    expect(product.image).toBeNull();
    expect(product.images).toEqual([]);
    expect(JSON.stringify(product)).not.toMatch(/unsplash/i);
  });

  test("bundleToCartProduct tidak memakai URL Unsplash", () => {
    const product = bundleToCartProduct(bundleWithoutPhoto);
    expect(product.image).toBeNull();
    expect(product.images).toEqual([]);
    expect(JSON.stringify(product)).not.toMatch(/unsplash/i);
  });

  test("MenuCard menampilkan tile netral, bukan foto stok", () => {
    const { container } = render(
      <MemoryRouter>
        <MenuCard product={productWithoutPhoto} />
      </MemoryRouter>,
    );
    expectNeutralTile(container, "N", "🍚");
  });

  test("BundleCard menampilkan tile netral, bukan foto stok", () => {
    const { container } = render(<BundleCard bundle={bundleWithoutPhoto} />);
    expectNeutralTile(container, "P", "⭐");
  });

  test("ProductQuickPreview menampilkan tile netral, bukan foto stok", () => {
    const { container } = render(
      <ProductQuickPreview
        product={productWithoutPhoto}
        open
        onClose={() => {}}
        onAdd={() => {}}
      />,
    );
    expectNeutralTile(container, "N", "🍚");
  });
});
