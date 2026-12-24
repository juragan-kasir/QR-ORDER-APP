import { useState } from "react";
import { fetchCustomerMenu } from "../services/productService";
import { ApiError } from "../services/apiClient";
import type { Product } from "../types";
import type { MenuCategoryUI } from "../services/productService";
import { useFetchEffect } from "./useFetch";

interface UseProductsResult {
  products: Product[];
  categories: MenuCategoryUI[];
  loading: boolean;
  error: string | null;
  /** Jenis galat untuk layar yang ramah pelanggan. */
  errorKind: MenuErrorKind | null;
  refetch: () => void;
}

// "closed": masa demo usaha habis (DR-33), modul QR dimatikan (DR-34), atau
// usahanya ditangguhkan (OUTLET_CLOSED).
const CLOSED_CODES = ["DEMO_EXPIRED", "MODULE_DISABLED", "OUTLET_CLOSED"];

export type MenuErrorKind = "not_found" | "network" | "closed" | "other";

export const menuErrorKind = (err: unknown): MenuErrorKind => {
  if (err instanceof ApiError) {
    if (err.status === 403 && CLOSED_CODES.includes(err.code ?? "")) return "closed";
    if (err.status === 404 || err.status === 400) return "not_found";
    if (err.status === 0) return "network";
  }
  return "other";
};

export function useProducts(storeId: string | null): UseProductsResult {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<MenuCategoryUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<MenuErrorKind | null>(null);

  const { isPending, refetch } = useFetchEffect(async (cancelled) => {
    if (!storeId) {
      setProducts([]);
      setCategories([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setErrorKind(null);
    try {
      const result = await fetchCustomerMenu(storeId);
      if (!cancelled()) {
        setProducts(result.products);
        setCategories(result.categories);
      }
    } catch (err) {
      if (!cancelled()) {
        setError(err instanceof Error ? err.message : "Gagal memuat menu");
        setErrorKind(menuErrorKind(err));
      }
    } finally {
      if (!cancelled()) setLoading(false);
    }
  }, [storeId]);

  return { products, categories, loading: loading || isPending, error, errorKind, refetch };
}
