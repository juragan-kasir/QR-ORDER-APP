import React, { useState, useMemo, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useCartStore } from "../store/useCartStore";
import { useOrderStore } from "../store/useOrderStore";
import { useCheckoutStore } from "../store/useCheckoutStore";
import StoreClosedNotice from "../components/StoreClosedNotice";
import { useStoreConfig } from "../hooks/useStoreConfig";
import { usePromos } from "../hooks/usePromos";
import { useCustomerQuote } from "../hooks/useCustomerQuote";
import type { Order, PaymentMethod } from "../types";
import PaymentMethods from "../components/PaymentMethods";
import { ChevronLeft, PartyPopper } from "lucide-react";
import { buildOrderItemsPayload } from "../utils/buildOrderItemsPayload";
import type { OrderItemPayload } from "../utils/buildOrderItemsPayload";
import {
  isSnapshotCurrent,
  matchChangedLines,
  parsePriceChangedData,
  snapshotCartLines,
  type MatchedChange,
  type SubmittedLine,
} from "../utils/priceChange";
import PriceChangeDialog from "../components/PriceChangeDialog";
import { ApiError } from "../services/apiClient";
import { invalidateCustomerMenu } from "../services/productService";
import { bareTableDesignator } from "../utils/tableDisplay";
import { useTableLabel } from "../hooks/useTableLabel";
import { cartSignature, getAttemptKey, clearAttemptKey } from "../utils/attemptKey";
import { getDinerSession } from "../utils/dinerSession";
import { formatRupiah } from "../lib/format";
import { nextOpenLabel } from "../utils/storeHours";

const PaymentPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { items, clearCart, subtotal } = useCartStore();
  const { applyServerPrices } = useCartStore();
  const createOrder = useOrderStore((state) => state.createOrder);
  const startAddRound = useOrderStore((state) => state.startAddRound);
  const { data: checkoutData, clearCheckoutData } = useCheckoutStore();
  const store = searchParams.get("store");
  // E-38: the summary shows the table NAME from the backend ("E1"), not
  // the raw id from the QR URL. The id stays as a fallback while loading
  // or if the label cannot be fetched.
  const urlTable = searchParams.get("table");
  const { label: tableLabel } = useTableLabel(store, urlTable || null);
  const displayTable =
    bareTableDesignator(tableLabel) ??
    bareTableDesignator(urlTable) ??
    urlTable ??
    "-";
  const {
    config,
    loading: configLoading,
    error: configError,
    refetch: refetchConfig,
  } = useStoreConfig(store);
  const { promos } = usePromos(store);
  // FG-PRICE-02: the backend prices the summary exactly as it will charge
  // the order (automatic campaign, PPN on the discounted subtotal).
  const quoteItems = useMemo(() => buildOrderItemsPayload(items), [items]);
  const { result: quoteResult } = useCustomerQuote(store, quoteItems);

  const href = (path: string) => {
    const sep = path.includes("?") ? "&" : "?";
    return `${path}${sep}table=${searchParams.get("table") || ""}&store=${searchParams.get("store") || ""}&session=${searchParams.get("session") || ""}`;
  };

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("QRIS");
  const [splitCount, setSplitCount] = useState(2);
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  // DR-23 K: the backend reports that this cart's attempt key already
  // recorded an order (409 IDEMPOTENCY_MISMATCH — e.g. the payment method
  // was changed after a first submit whose answer never arrived). The order
  // exists: never resubmit, never mint a new key; send the diner to the
  // table's active orders instead.
  const [orderAlreadyRecorded, setOrderAlreadyRecorded] = useState(false);
  // DR-11: pending price-change confirmation. Holds the submit-time cart
  // snapshot plus the matched backend mismatches. Never triggers a submit
  // on its own — only an explicit confirm does, and only while the live
  // cart still matches the snapshot.
  const [priceConflict, setPriceConflict] = useState<{
    snapshot: string;
    submitted: SubmittedLine[];
    changes: MatchedChange[];
  } | null>(null);
  const [confirming, setConfirming] = useState(false);
  // DR-23 K: idempotency key bound to the exact submitted lines and
  // persisted in sessionStorage — a reload/timeout-after-success followed
  // by retry reuses the same key (backend dedupes) instead of minting a
  // second order. Computed from the live cart: the confirm-price-change
  // path's snapshot check guarantees the cart still matches, hence the
  // same key (the 409 wrote nothing, so it cannot replay a stale order).
  // Unit prices are excluded from the signature on purpose (see attemptKey).
  const attemptSignature = () =>
    cartSignature(
      items.map((i) => ({
        id: String(i.id),
        quantity: i.quantity,
        customizationKey: JSON.stringify(i.customization ?? null),
      })),
      searchParams.get("store"),
      searchParams.get("table"),
    );
  // Synchronous re-entry guard on order submission: prevents a fast
  // double-tap (before React re-renders with `processing` true and the
  // button disabled) from issuing two orders. Reset on failure so the
  // customer can retry after a genuine error.
  const submitAttemptedRef = useRef(false);

  // Checked before the missing-checkout-data guard below: a successful
  // handlePayment() clears the cart and checkout snapshot as part of
  // finishing the order, which would otherwise make that guard fire on the
  // very next render and permanently hide this screen — the customer would
  // never see their own successful order's confirmation. Only genuinely
  // invalid entry to this page (no checkout data, success never set)
  // should fall through to the guard below.
  if (success) {
    return (
      <div className="text-center py-20 space-y-6">
        <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-success/15  mb-2">
          <PartyPopper size={48} className="text-success" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">
          Pesanan Berhasil!
        </h2>
        {/* DR-04: the order is placed but unpaid — settlement happens at the
            cashier. State this explicitly so the diner never believes the
            order tap collected payment. */}
        <p className="text-muted-foreground">
          Pesananmu sedang diproses. Tunggu ya!
        </p>
        <p className="text-sm font-medium text-warning ">
          Pesanan ini belum dibayar — tunjukkan nomor pesanan dan bayar di kasir.
        </p>

        {confirmedOrder && (
          <div className="bg-card rounded-3xl p-6 space-y-3 border border-border shadow-sm mx-auto max-w-sm text-left">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground text-sm">
                Nomor Pesanan
              </span>
              <span className="font-bold text-primary text-lg">
                {confirmedOrder.orderNumber || confirmedOrder.id}
              </span>
            </div>
            {confirmedOrder.tableNumber && (
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground text-sm">
                  Meja
                </span>
                <span className="font-medium text-foreground">
                  {displayTable}
                </span>
              </div>
            )}
            {config.storeName && (
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground text-sm">
                  Restoran
                </span>
                <span className="font-medium text-foreground">
                  {config.storeName}
                </span>
              </div>
            )}
            {/* FG-PRICE-02: the total the backend recorded for this order —
                what the cashier will collect. */}
            {(confirmedOrder.discount ?? 0) > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground text-sm">Diskon</span>
                <span className="font-medium text-success ">
                  −{formatRupiah(confirmedOrder.discount ?? 0)}
                </span>
              </div>
            )}
            {Number.isFinite(confirmedOrder.total) && (
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground text-sm">
                  Total Tagihan
                </span>
                <span className="font-bold text-foreground">
                  {formatRupiah(confirmedOrder.total)}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col gap-3 pt-4">
          <button
            onClick={() => navigate(href("/orders"))}
            className="bg-primary text-white px-8 py-3.5 rounded-2xl font-bold tap-scale shadow-lg shadow-primary/20"
          >
            Lihat Pesanan
          </button>
          {/* Satu meja hanya boleh punya satu order aktif (BE menolak order
              kedua dengan TABLE_OCCUPIED). Selama order ini belum dibayar,
              "Pesan Lagi" menambah ronde ke order yang sama (open bill,
              BE batch B9); setelah lunas, mulai order baru. */}
          {confirmedOrder?.paymentStatus === "paid" ? (
            <button
              onClick={() => navigate(href("/"))}
              className="text-primary font-bold text-sm"
            >
              Pesan Lagi
            </button>
          ) : confirmedOrder?.publicToken ? (
            <button
              onClick={() => {
                startAddRound({
                  publicToken: confirmedOrder.publicToken as string,
                  orderNumber: confirmedOrder.orderNumber || confirmedOrder.id,
                  storeId: searchParams.get("store"),
                  tableId: searchParams.get("table"),
                });
                navigate(href("/"));
              }}
              className="text-primary font-bold text-sm"
            >
              Pesan Lagi (tambah ke pesanan ini)
            </button>
          ) : (
            <p className="text-muted-foreground text-sm font-medium">
              Ingin tambah pesanan? Bayar pesanan ini di kasir dulu.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!checkoutData || items.length === 0) {
    return (
      <div className="text-center py-24">
        <p className="text-5xl mb-4">📋</p>
        <p className="text-muted-foreground font-medium">
          Tidak ada data pembayaran.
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

  const { customerName } = checkoutData;
  // Derived from the live cart, not the subtotal snapshotted at checkout —
  // the submitted order payload below is also built from the live cart, so
  // this keeps what the customer is shown in sync with what they're
  // actually charged, even if the cart changed after Checkout (e.g. back
  // button + quantity edit).
  // FG-PRICE-02: with a valid order quote every figure below is the
  // backend's — the same numbers the order will be charged. Without one
  // (network error, refusal) the summary falls back to the cart with no
  // discount, which can only overstate the total, and says so.
  const quote = quoteResult?.status === "ok" ? quoteResult.quote : null;
  const quoteUnavailable = quoteResult?.status === "error";
  const subtotalValue = quote ? quote.subTotal : subtotal();
  const discountLines = quote ? quote.discountApplied : [];
  // DR-17: meaningful only while the backend tax quote is valid
  // (status "ok"). Any other status renders placeholders/an error state
  // and blocks submission below — never a zero-tax total.
  const taxReady = config.status === "ok";
  const tax = quote ? quote.taxAmount : Math.round(subtotalValue * config.taxRate);
  const serviceCharge = quote
    ? quote.serviceChargeAmount
    : Math.round(subtotalValue * (config.serviceChargeRate ?? 0));
  const total = quote ? quote.totalPrice : subtotalValue + tax + serviceCharge;

  // DR-11: one guarded submission. Captures the cart snapshot the 409
  // indexes refer to; a PRICE_CHANGED mismatch opens the confirmation
  // dialog instead of retrying. Returns true on success.
  const submitOrder = async (
    payloadItems: OrderItemPayload[],
    snapshot: string,
    submitted: SubmittedLine[],
  ): Promise<boolean> => {
    const urlTable = searchParams.get("table");
    const urlStore = searchParams.get("store");
    const signature = attemptSignature();
    try {
      const order = await createOrder({
        store: Number(urlStore),
        tableId: urlTable ? Number(urlTable) : undefined,
        customerName: customerName || undefined,
        paymentMethod: selectedMethod,
        // D-10: the diner's own device token, not the shared table QR value.
        session: getDinerSession(store),
        idempotencyKey: getAttemptKey(signature),
        splitCount: selectedMethod === "Split Bill" ? splitCount : undefined,
        items: payloadItems,
      });
      clearAttemptKey(signature);
      clearCart();
      clearCheckoutData();
      setPriceConflict(null);
      setConfirmedOrder(order);
      setSuccess(true);
      return true;
    } catch (err) {
      // DR-23 K: an order for this attempt already exists. The public QR
      // endpoint does not identify it (no existingOrder), so recovery goes
      // through the table's active orders (/orders). The attempt key and
      // cart are left untouched — no automatic retry, no new attempt.
      if (err instanceof ApiError && err.status === 409 && err.code === "IDEMPOTENCY_MISMATCH") {
        setPriceConflict(null);
        setPaymentError(null);
        setOrderAlreadyRecorded(true);
        return false;
      }
      // DR-11: a price mismatch must never auto-retry. Park the
      // snapshot-bound mismatches for explicit customer confirmation.
      if (err instanceof ApiError && err.status === 409 && err.code === "PRICE_CHANGED") {
        const mismatches = parsePriceChangedData(err.data);
        const changes =
          mismatches === null
            ? []
            : matchChangedLines(submitted, mismatches);
        if (changes.length > 0) {
          setPriceConflict({ snapshot, submitted, changes });
          return false;
        }
      }
      // BRD BR-06: the ingredients cannot make this order (or a menu has no
      // active recipe). The server message names the menus; the cached menu
      // is dropped so going back shows the current portions.
      if (
        err instanceof ApiError &&
        err.status === 409 &&
        (err.code === "INGREDIENT_STOCK_CONFLICT" || err.code === "RECIPE_UNAVAILABLE")
      ) {
        if (store) invalidateCustomerMenu(store);
        setPaymentError(
          `${err.message}. Kurangi jumlah atau ganti menu, lalu coba lagi.`,
        );
        return false;
      }
      // FL-09: the outlet closed while the diner was ordering. The cart stays.
      if (err instanceof ApiError && err.code === "STORE_CLOSED") {
        const opens = nextOpenLabel((err.data as { nextOpenAt?: string | null } | undefined)?.nextOpenAt);
        setPaymentError(
          `Outlet baru saja tutup${opens ? `, buka lagi ${opens}` : ""}. Pesananmu belum dibuat, isi keranjang tetap tersimpan.`,
        );
        return false;
      }
      // DR-09: a table-occupied refusal must explain the one-open-order
      // rule, never surface an opaque backend error.
      if (
        err instanceof ApiError &&
        err.status === 400 &&
        err.message.toLowerCase().includes("occupied")
      ) {
        setPaymentError(
          "Meja ini masih memiliki pesanan aktif. Selesaikan atau bayar pesanan yang berjalan dulu, atau panggil pelayan untuk bantuan.",
        );
        return false;
      }
      // E-40: no response means the order may or may not have reached the
      // server. The attempt key and cart are kept, so pressing the button
      // again reuses the same key and cannot double-charge. Never show the
      // raw transport text ("Network Error").
      if (err instanceof ApiError && err.status === 0) {
        setPaymentError(
          "Koneksi terputus. Pesananmu belum pasti terkirim. Tekan Buat Pesanan lagi, tidak akan dobel.",
        );
        return false;
      }
      setPaymentError(
        err instanceof Error ? err.message : "Gagal membuat pesanan. Coba lagi.",
      );
      return false;
    }
  };

  const handlePayment = async () => {
    // DR-17: without a valid backend tax quote the displayed total cannot
    // match what the backend would charge — refuse to submit. The cart and
    // checkout data are untouched, so nothing is lost.
    if (!taxReady) return;
    if (config.storeIsOpen === false) return;
    if (orderAlreadyRecorded) return;
    if (submitAttemptedRef.current) return;
    submitAttemptedRef.current = true;
    setProcessing(true);
    setPaymentError(null);
    try {
      // Table AND store binding must come from the QR-derived URL context,
      // not from checkout state a customer could have edited — the QR link
      // already encodes the real table/store ids (see FE-POS-App
      // TableQRModal), and the backend looks orders up by exactly those ids.
      const payloadItems = buildOrderItemsPayload(items);
      const snapshot = snapshotCartLines(items);
      const submitted: SubmittedLine[] = items.map((item, i) => ({
        key: item.id,
        name: item.name,
        unitPrice: item.price,
        quantity: item.quantity,
        productId: payloadItems[i]?.productId,
        bundleId: payloadItems[i]?.bundleId ?? undefined,
      }));
      await submitOrder(payloadItems, snapshot, submitted);
    } finally {
      // Allow a retry attempt on failure — the duplicate-flag is only meant
      // to stop an accidental double-tap from issuing two orders, not to
      // trap the customer out of trying again after a genuine failure.
      submitAttemptedRef.current = false;
      setProcessing(false);
    }
  };

  // DR-11: explicit customer confirmation. Resubmits only while the live
  // cart still matches the snapshot the 409 indexes were verified against,
  // with the accepted server prices and the SAME idempotency key (the 409
  // wrote nothing, so the key cannot replay a stale order).
  const handleConfirmPriceChange = async () => {
    if (!priceConflict || confirming) return;
    setConfirming(true);
    try {
      const liveItems = useCartStore.getState().items;
      if (!isSnapshotCurrent(liveItems, priceConflict.snapshot)) return;
      // Position-precise (F1): each change carries its submit-time cart
      // position — the backend `index` counts submitted lines in order, and
      // the snapshot check above guarantees the live cart still has that
      // exact order (same length, ids, customizations, prices). Reference
      // lookup recovers the position; product ID alone would hit every
      // same-product sibling sharing customizations/prices.
      const submitOrderLines = priceConflict.submitted;
      applyServerPrices(
        priceConflict.changes.map((c) => ({
          index: submitOrderLines.indexOf(c.line),
          price: c.currentPrice,
        })),
      );
      const updated = useCartStore.getState().items;
      const payloadItems = buildOrderItemsPayload(updated);
      const snapshot = snapshotCartLines(updated);
      const submitted: SubmittedLine[] = updated.map((item, i) => ({
        key: item.id,
        name: item.name,
        unitPrice: item.price,
        quantity: item.quantity,
        productId: payloadItems[i]?.productId,
        bundleId: payloadItems[i]?.bundleId ?? undefined,
      }));
      await submitOrder(payloadItems, snapshot, submitted);
    } finally {
      setConfirming(false);
    }
  };

  const handleDeclinePriceChange = () => {
    setPriceConflict(null);
  };

  // Live staleness: the cart changed after the 409 (or while the dialog is
  // open) — withhold confirm and send the customer back to the cart.
  const conflictStale =
    priceConflict !== null &&
    !isSnapshotCurrent(items, priceConflict.snapshot);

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
          Pembayaran
        </h2>
      </div>

      {orderAlreadyRecorded && (
        <div
          role="alert"
          data-testid="order-already-recorded"
          className="bg-warning/10  border border-warning/30  rounded-2xl p-4 space-y-3"
        >
          <p className="text-warning  text-sm font-bold">
            Pesanan ini sudah tercatat
          </p>
          <p className="text-warning  text-sm">
            Pesanan untuk keranjang ini sudah diterima sebelumnya, jadi tidak dikirim lagi. Lihat
            statusnya di halaman Pesanan, atau panggil pelayan bila perlu bantuan.
          </p>
          <button
            type="button"
            onClick={() => navigate(href("/orders"))}
            className="px-4 py-2 rounded-xl font-bold text-sm bg-primary text-white"
          >
            Lihat Pesanan
          </button>
        </div>
      )}

      <StoreClosedNotice config={config} onRecheck={refetchConfig} />

      {paymentError && (
        <div className="bg-destructive/10  border border-destructive/30  rounded-2xl p-4">
          <p className="text-destructive  text-sm font-medium">
            {paymentError}
          </p>
        </div>
      )}

      {/* DR-17: tax-quote status. A missing/invalid quote blocks checkout
          with an explicit message — the summary below never presents a
          zero-tax total as final, and the pay button stays disabled. */}
      {configError && (
        <div className="bg-warning/10  border border-warning/30  rounded-2xl p-4 space-y-3">
          <p className="text-warning  text-sm font-medium">
            {configError}
          </p>
          <button
            type="button"
            onClick={refetchConfig}
            className="px-4 py-2 rounded-xl font-bold text-sm bg-card border border-warning/30  text-warning "
          >
            Coba lagi
          </button>
        </div>
      )}

      <div className="bg-card rounded-3xl p-6 space-y-3 border border-border shadow-sm">
        <h3 className="font-bold text-foreground">
          Ringkasan Pesanan
        </h3>
        {config.storeName && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Restoran</span>
            <span className="font-medium text-foreground">
              {config.storeName}
            </span>
          </div>
        )}
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Meja</span>
          <span className="font-medium text-foreground">
            {displayTable}
          </span>
        </div>
        {customerName && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Pelanggan</span>
            <span className="font-medium text-foreground">
              {customerName}
            </span>
          </div>
        )}
        <div className="space-y-1.5 pt-2 border-t border-border">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="text-foreground/80">
              {formatRupiah(subtotalValue)}
            </span>
          </div>
          {discountLines.map((line) => (
            <div key={line.campaignId} className="flex justify-between text-sm">
              <span className="text-success ">{line.name}</span>
              <span className="text-success ">
                −{formatRupiah(line.amount)}
              </span>
            </div>
          ))}
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              Pajak ({taxReady ? `${Math.round(config.taxRate * 100)}%` : "…"})
            </span>
            <span className="text-foreground/80">
              {taxReady ? formatRupiah(tax) : "…"}
            </span>
          </div>
          {/* DR-17: QR service charge is not applicable when the quote
              marks it null — the row is hidden and nothing is added to the
              total. A numeric 0 is shown as 0% and adds nothing. */}
          {config.serviceChargeRate !== null && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                Service (
                {taxReady
                  ? `${Math.round(config.serviceChargeRate * 100)}%`
                  : "…"}
                )
              </span>
              <span className="text-foreground/80">
                {taxReady ? formatRupiah(serviceCharge) : "…"}
              </span>
            </div>
          )}
        </div>
        <div className="flex justify-between font-bold text-lg pt-2 border-t border-border">
          <span className="text-foreground">Total</span>
          <span className="text-primary">
            {taxReady ? formatRupiah(total) : "…"}
          </span>
        </div>
        {quoteUnavailable && (
          <p className="text-xs text-muted-foreground">
            Promo otomatis belum bisa dihitung sekarang. Total akhir dihitung
            saat pesanan dibuat dan tidak akan lebih tinggi dari ini.
          </p>
        )}
      </div>

      {promos.length > 0 && (
        <div className="bg-primary/5 dark:bg-primary/10 rounded-3xl p-5 space-y-3 border border-primary/15 dark:border-primary/20">
          <h3 className="font-bold text-sm text-foreground">
            🎁 Promo Berjalan
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Promo otomatis yang berlaku sudah dihitung di ringkasan di atas.
            Untuk promo berkode, sebutkan kodenya ke kasir saat membayar.
          </p>
          <div className="space-y-2">
            {promos.map((promo) => (
              <div
                key={promo.id}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span className="text-foreground/80 min-w-0 truncate">
                  {promo.name}
                </span>
                {promo.code && (
                  <span className="bg-card border border-primary/20 text-primary text-xs font-mono font-bold px-2.5 py-1 rounded-lg shrink-0">
                    {promo.code}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <PaymentMethods
        selectedMethod={selectedMethod}
        onSelect={setSelectedMethod}
        splitCount={splitCount}
        onSplitChange={setSplitCount}
        // DR-17 (F1): the split-bill amount must come from the verified
        // total only — null withholds it while the quote is not valid.
        total={taxReady ? total : null}
      />

      {/* Fixed on mobile so the primary action stays reachable without
          scrolling past the order summary; bottom-[64px] clears the fixed
          mobile bottom nav (Layout.tsx), which sits below it. Reverts to a
          normal in-flow button on desktop (md:), where there is no bottom
          nav. */}
      <div className="fixed inset-x-0 bottom-[64px] z-40 bg-secondary/95 backdrop-blur-lg border-t border-border px-4 py-3 md:static md:inset-auto md:z-auto md:bg-transparent md:dark:bg-transparent md:backdrop-blur-none md:border-0 md:px-0 md:py-0">
        <button
          onClick={handlePayment}
          disabled={processing || !taxReady || orderAlreadyRecorded || config.storeIsOpen === false}
          className="w-full bg-primary text-white py-4 rounded-2xl font-bold tap-scale disabled:opacity-50 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-shadow"
        >
          {processing ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Memproses...
            </span>
          ) : taxReady ? (
            // DR-04: this CTA places an unpaid order — settlement (and any
            // payment) happens at the cashier. The label must never imply
            // the diner has paid.
            `Buat Pesanan — ${formatRupiah(total)}`
          ) : configLoading ? (
            "Memuat…"
          ) : (
            "Buat Pesanan"
          )}
        </button>
      </div>

      <PriceChangeDialog
        open={priceConflict !== null}
        changes={(priceConflict?.changes || []).map((c) => ({
          name: c.line.name,
          quantity: c.line.quantity,
          expectedPrice: c.expectedPrice,
          currentPrice: c.currentPrice,
        }))}
        confirming={confirming}
        stale={conflictStale}
        onConfirm={handleConfirmPriceChange}
        onDecline={handleDeclinePriceChange}
      />
    </div>
  );
};

export default PaymentPage;
