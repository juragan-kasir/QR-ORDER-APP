import React, { useState, useId } from "react";
import { useCartStore } from "../store/useCartStore";
import { useNavigate, useSearchParams } from "react-router-dom";
import CartSummary from "../components/CartSummary";
import BundleBadge from "../components/BundleBadge";
import { ChevronLeft, ShoppingCart } from "lucide-react";
import { useCheckoutStore } from "../store/useCheckoutStore";
import StoreClosedNotice from "../components/StoreClosedNotice";
import { useStoreConfig } from "../hooks/useStoreConfig";
import { useTableLabel } from "../hooks/useTableLabel";
import { bareTableDesignator } from "../utils/tableDisplay";
import LengthCounter from "../components/LengthCounter";
import { FIELD_LIMITS, limitBorder } from "../utils/fieldLimits";
import { readRememberedName, rememberName } from "../utils/rememberedName";
import { formatRupiah } from "../lib/format";

const CheckoutPage: React.FC = () => {
  const nameCounterId = useId();
  const { items, subtotal } = useCartStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setCheckoutData } = useCheckoutStore();
  const store = searchParams.get("store");
  const { config, error: configError, refetch: recheckStore } = useStoreConfig(store);

  const href = (path: string) => {
    const sep = path.includes("?") ? "&" : "?";
    return `${path}${sep}table=${searchParams.get("table") || ""}&store=${searchParams.get("store") || ""}&session=${searchParams.get("session") || ""}`;
  };
  // Table identity must come from the QR-derived URL context, not a
  // customer-editable field — see Layout.tsx, which already refuses to
  // render this page at all unless `table` is present in the URL.
  const tableNumber = searchParams.get("table") || "";
  const { label: tableLabel, loading: tableLabelLoading } = useTableLabel(
    store,
    tableNumber || null,
  );
  const displayTable =
    bareTableDesignator(tableLabel) ?? (tableLabelLoading ? null : "-");
  const [customerName, setCustomerName] = useState(readRememberedName);

  if (items.length === 0) {
    return (
      <div className="text-center py-24">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-muted mb-6">
          <ShoppingCart
            size={36}
            className="text-muted-foreground"
          />
        </div>
        <p className="text-muted-foreground font-medium">
          Keranjang kosong.
        </p>
        <button
          onClick={() => navigate(href("/"))}
          className="mt-4 text-primary font-bold text-sm"
        >
          Kembali ke Menu
        </button>
      </div>
    );
  }

  const handleSubmit = () => {
    rememberName(customerName);
    const checkoutData = {
      tableNumber,
      customerName: customerName.trim() || undefined,
      subtotal: subtotal(),
    };
    setCheckoutData(checkoutData);
    navigate(href("/payment"));
  };

  return (
    <div className="space-y-6 pb-40 md:pb-20">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          aria-label="Kembali"
          className="p-2 bg-card rounded-full shadow-sm border border-border text-foreground/80"
        >
          <ChevronLeft size={20} />
        </button>
        <h2 className="text-2xl font-bold text-foreground">
          Checkout
        </h2>
      </div>

      <div className="bg-card rounded-3xl p-6 space-y-5 border border-border shadow-sm">
        <div>
          <h3 className="font-bold text-foreground">
            Informasi Meja
          </h3>
          {config.storeName && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {config.storeName}
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1.5">
            Nomor Meja
          </label>
          <div className="flex items-center gap-2">
            <span className="bg-primary/10 text-primary px-4 py-2.5 rounded-2xl text-sm font-bold">
              Meja {displayTable ?? "…"}
            </span>
            <span className="text-xs text-muted-foreground">
              Sesuai QR yang kamu scan
            </span>
          </div>
        </div>
        <div>
          <label htmlFor={`${nameCounterId}-input`} className="block text-sm font-medium text-foreground/80 mb-1.5">
            Nama Pelanggan
            <span className="text-muted-foreground">
              {" "}
              (opsional)
            </span>
          </label>
          <input
            id={`${nameCounterId}-input`}
            type="text"
            autoComplete="name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Nama kamu"
            maxLength={FIELD_LIMITS.PERSON_NAME}
            aria-describedby={nameCounterId}
            className={`w-full p-3.5 border-2 ${limitBorder(customerName, FIELD_LIMITS.PERSON_NAME, "border-border focus:ring-primary/30 focus:border-primary")} rounded-2xl text-sm focus:outline-none focus:ring-2 bg-muted text-foreground placeholder:text-muted-foreground transition-colors`}
          />
          <LengthCounter
            id={nameCounterId}
            length={customerName.length}
            max={FIELD_LIMITS.PERSON_NAME}
          />
          {/* DR-16: free text never unlocks member benefits — the name is
              only a table label for the staff. Staff attach a verified
              member at settlement instead. */}
          <p className="text-xs text-muted-foreground mt-1.5">
            Supaya pelayan tahu pesanan ini punya siapa. Belum termasuk poin member.
          </p>
        </div>
      </div>

      <CartSummary />

      <div className="bg-card rounded-3xl p-4 space-y-2 border border-border shadow-sm">
        {items.map((item) => (
          <div key={item.id} className="flex justify-between text-sm gap-2">
            <span className="text-foreground/80 flex items-center gap-1.5 min-w-0 truncate">
              {item.name} x{item.quantity}
              {item.bundleId && <BundleBadge />}
            </span>
            <span className="font-medium text-foreground shrink-0">
              {formatRupiah(item.totalPrice)}
            </span>
          </div>
        ))}
      </div>

      <StoreClosedNotice config={config} onRecheck={recheckStore} />

      {/* Fixed on mobile so the primary action stays reachable without
          scrolling past the item list; bottom-[64px] clears the fixed
          mobile bottom nav (Layout.tsx), which sits below it. Reverts to a
          normal in-flow button on desktop (md:), where there is no bottom
          nav. */}
      <div className="fixed inset-x-0 bottom-[64px] z-40 bg-secondary/95 backdrop-blur-lg border-t border-border px-4 py-3 md:static md:inset-auto md:z-auto md:bg-transparent md:dark:bg-transparent md:backdrop-blur-none md:border-0 md:px-0 md:py-0">
        {/* DR-17: totals cannot be committed while authoritative rates are
            unavailable — the payment step blocks too, but stopping here
            avoids a dead-end trip through the flow. */}
        <button
          onClick={handleSubmit}
          disabled={!!configError || config.storeIsOpen === false}
          className="w-full bg-primary text-white py-4 rounded-2xl font-bold tap-scale disabled:opacity-50 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-shadow"
        >
          {config.storeIsOpen === false ? "Outlet sedang tutup" : "Lanjut ke Pembayaran"}
        </button>
      </div>
    </div>
  );
};

export default CheckoutPage;
