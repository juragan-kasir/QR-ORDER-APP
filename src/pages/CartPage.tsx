import React, { useState } from "react";
import { useCartStore } from "../store/useCartStore";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Trash2, ShoppingBag } from "lucide-react";
import StoreClosedNotice from "../components/StoreClosedNotice";
import CartSummary from "../components/CartSummary";
import BundleBadge from "../components/BundleBadge";
import ProductImageFallback from "../components/ProductImageFallback";
import { useDialogA11y } from "../hooks/useDialogA11y";
import { useStoreConfig } from "../hooks/useStoreConfig";
import { useTableLabel } from "../hooks/useTableLabel";
import { bareTableDesignator } from "../utils/tableDisplay";
import { useOrderStore } from "../store/useOrderStore";
import AddRoundCta from "../components/AddRoundCta";
import { formatRupiah } from "../lib/format";

const CartPage: React.FC = () => {
  const { items, removeItem, updateQuantity, clearCart } = useCartStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const table = searchParams.get("table");
  const store = searchParams.get("store");
  const { config, refetch: recheckStore } = useStoreConfig(store);
  const { label: tableLabel, loading: tableLabelLoading } = useTableLabel(store, table);
  const displayTable =
    bareTableDesignator(tableLabel) ?? (tableLabelLoading ? null : "-");
  const addRoundTarget = useOrderStore((state) => state.addRoundTarget);
  const activeRound =
    addRoundTarget &&
    addRoundTarget.storeId === searchParams.get("store") &&
    addRoundTarget.tableId === searchParams.get("table")
      ? addRoundTarget
      : null;
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const closeClearConfirm = () => setShowClearConfirm(false);
  const clearConfirmTitleId = React.useId();
  const clearConfirmPanelRef = useDialogA11y<HTMLDivElement>(
    showClearConfirm,
    closeClearConfirm,
  );

  const href = (path: string) => {
    const sep = path.includes("?") ? "&" : "?";
    return `${path}${sep}table=${searchParams.get("table") || ""}&store=${searchParams.get("store") || ""}&session=${searchParams.get("session") || ""}`;
  };


  if (items.length === 0) {
    return (
      <div className="text-center py-24">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-muted mb-6">
          <ShoppingBag size={36} className="text-muted-foreground" />
        </div>
        <p className="text-lg font-bold text-foreground/80">
          Keranjang masih kosong nih.
        </p>
        <p className="text-muted-foreground text-sm mt-1">
          Yuk pilih menu favoritmu!
        </p>
        <button
          onClick={() => navigate(href("/"))}
          className="mt-6 bg-primary text-white px-8 py-3 rounded-2xl font-bold tap-scale shadow-lg shadow-primary/20"
        >
          Mulai Pesan
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-40 md:pb-20">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">
          Keranjang kamu
        </h2>
        <button
          onClick={() => setShowClearConfirm(true)}
          className="text-sm text-destructive font-medium hover:text-destructive px-3 py-2.5 rounded-full hover:bg-destructive/10  transition-colors"
        >
          Kosongkan
        </button>
      </div>

      {showClearConfirm && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            closeClearConfirm();
          }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            ref={clearConfirmPanelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={clearConfirmTitleId}
            tabIndex={-1}
            className="w-full max-w-sm bg-card rounded-3xl shadow-2xl p-6 space-y-4 outline-none"
          >
            <h3
              id={clearConfirmTitleId}
              className="text-lg font-bold text-foreground"
            >
              Kosongkan Keranjang?
            </h3>
            <p className="text-sm text-muted-foreground">
              Semua menu di keranjang akan dihapus dan kamu perlu memilih lagi
              dari awal.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={closeClearConfirm}
                className="flex-1 py-3 rounded-2xl font-bold text-sm bg-muted text-foreground/80 hover:bg-muted-foreground/10 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  clearCart();
                  setShowClearConfirm(false);
                }}
                className="flex-1 py-3 rounded-2xl font-bold text-sm bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {table && (
          <span className="bg-primary/10 text-primary px-3 py-1.5 rounded-full font-medium">
            Meja {displayTable ?? "…"}
          </span>
        )}
        {searchParams.get("store") && (
          <span className="bg-muted px-3 py-1.5 rounded-full font-medium">
            {config.storeName || "Toko"}
          </span>
        )}
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="bg-card p-4 rounded-2xl flex items-start gap-3 border border-border shadow-sm"
          >
            {item.image ? (
              <img
                src={item.image}
                alt={item.name}
                className="w-16 h-16 rounded-xl object-cover shrink-0"
                loading="lazy"
              />
            ) : (
              <ProductImageFallback
                name={item.name}
                category={item.category}
                size="sm"
                className="w-16 h-16 rounded-xl shrink-0"
              />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-bold line-clamp-2 break-words text-foreground">
                    {item.name}
                  </h4>
                  {item.bundleId && <BundleBadge />}
                </div>
                <button
                  onClick={() => removeItem(item.id)}
                  aria-label={`Hapus ${item.name}`}
                  className="w-10 h-10 flex items-center justify-center rounded-full text-muted-foreground -mr-2 -mt-2 shrink-0 hover:text-destructive transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              {item.bundleItems && item.bundleItems.length > 0 && (
                <p className="text-xs text-muted-foreground truncate">
                  Isi:{" "}
                  {item.bundleItems
                    .map((b) => (b.quantity > 1 ? `${b.name} x${b.quantity}` : b.name))
                    .join(", ")}
                </p>
              )}
              {item.customization?.size && (
                <p className="text-xs text-muted-foreground">
                  {item.customization.size}
                </p>
              )}
              {item.customization?.selectedOptions && item.customization.selectedOptions.length > 0 && (
                <p className="text-xs text-muted-foreground truncate">
                  {item.customization.selectedOptions
                    .map((o) => `${o.groupName}: ${o.choiceName}`)
                    .join(", ")}
                </p>
              )}
              {item.customization?.addOns && item.customization.addOns.length > 0 && (
                <p className="text-xs text-muted-foreground truncate">
                  {item.customization.addOns.map((a) => a.name).join(", ")}
                </p>
              )}
              {item.customization?.spiciness && (
                <p className="text-xs text-muted-foreground">
                  Pedas: {item.customization.spiciness}
                </p>
              )}
              {item.customization?.notes && (
                <p className="text-xs text-muted-foreground italic truncate">
                  "{item.customization.notes}"
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="whitespace-nowrap font-bold text-primary">
                  {formatRupiah(item.price)}
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    aria-label="Kurangi jumlah"
                    className="w-10 h-10 rounded-full bg-muted flex items-center justify-center font-bold text-foreground/80 hover:bg-muted-foreground/10 transition-colors"
                  >
                    −
                  </button>
                  <span className="font-bold w-6 text-center text-foreground">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    aria-label="Tambah jumlah"
                    className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold hover:bg-primary hover:text-white transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <CartSummary />

      {!activeRound && <StoreClosedNotice config={config} onRecheck={recheckStore} />}

      {/* Fixed on mobile so the primary action stays reachable without
          scrolling through the whole cart; bottom-[64px] clears the fixed
          mobile bottom nav (Layout.tsx), which sits below it. Reverts to a
          normal in-flow button on desktop (md:), where there is no bottom
          nav and the page is short enough not to need this. */}
      <div className="fixed inset-x-0 bottom-[64px] z-40 bg-secondary/95 backdrop-blur-lg border-t border-border px-4 py-3 md:static md:inset-auto md:z-auto md:bg-transparent md:dark:bg-transparent md:backdrop-blur-none md:border-0 md:px-0 md:py-0">
        {activeRound ? (
          <AddRoundCta target={activeRound} onDone={() => navigate(href("/orders"))} />
        ) : (
          <button
            onClick={() => navigate(href("/checkout"))}
            disabled={config.storeIsOpen === false}
            className="w-full bg-primary text-white py-4 rounded-2xl font-bold tap-scale disabled:opacity-50 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-shadow"
          >
            {config.storeIsOpen === false ? "Outlet sedang tutup" : "Lanjut ke Checkout"}
          </button>
        )}
      </div>
    </div>
  );
};

export default CartPage;
