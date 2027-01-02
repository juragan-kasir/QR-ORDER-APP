import React, { useEffect, useState } from "react";
import { useOrderStore } from "../store/useOrderStore";
import CallWaiterButton from "../components/CallWaiterButton";
import { Headphones, RefreshCw } from "lucide-react";
import { useSettingsStore } from "../store/useSettingsStore";
import { useSearchParams } from "react-router-dom";
import { formatDateTime } from "../lib/format";
import { DEVICE_TIMEZONE } from "../lib/deviceTimezone";

const statusStyle: Record<string, { badge: string; label: string }> = {
  Pending: {
    badge:
      "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400",
    label: "Menunggu pelayan",
  },
  Approved: {
    badge: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400",
    label: "Pelayan menuju meja",
  },
  Rejected: {
    badge: "bg-destructive/15  text-destructive ",
    label: "Tidak bisa dipenuhi",
  },
  Done: {
    badge:
      "bg-success/15  text-success ",
    label: "Selesai",
  },
};

const typeIcon: Record<string, string> = {
  Sendok: "🥄",
  Tisu: "🧻",
  Refill: "🥤",
  Bill: "🧾",
  "Panggil Pelayan": "🧑‍🍳",
};

const WaiterPage: React.FC = () => {
  const allRequests = useOrderStore((state) => state.waiterRequests);
  const fetchWaiterRequests = useOrderStore(
    (state) => state.fetchWaiterRequests,
  );
  const { settings } = useSettingsStore();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);

  const storeId = searchParams.get("store") || settings.storeId;
  const tableId =
    searchParams.get("table") || settings.tableNumber || undefined;

  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!storeId) return;
    let active = true;
    setLoadError(null);
    fetchWaiterRequests(storeId, tableId)
      .then(() => {
        if (active) setLoadError(null);
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : "Gagal memuat riwayat permintaan.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, tableId, reloadKey]);

  // Selama ada permintaan yang belum selesai, status diperbarui sendiri tiap 10
  // detik (dan saat tab dibuka lagi), jadi pelanggan tahu pelayan sudah menuju meja.
  const hasOpenRequest = allRequests.some((req) => req.status === "Pending" || req.status === "Approved");
  useEffect(() => {
    if (!storeId || !hasOpenRequest) return;
    const refresh = () => {
      if (document.visibilityState === "visible") setReloadKey((key) => key + 1);
    };
    const timer = window.setInterval(refresh, 10_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [storeId, hasOpenRequest]);

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">
          Pelayan
        </h2>
        <button
          onClick={() => setReloadKey((k) => k + 1)}
          className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 transition-colors"
        >
          <RefreshCw size={14} /> Muat ulang
        </button>
      </div>

      {loadError && (
        <div className="bg-destructive/10  border border-destructive/30  rounded-2xl p-4 flex items-center justify-between gap-3">
          <p className="text-sm text-destructive ">{loadError}</p>
          <button
            onClick={() => setReloadKey((k) => k + 1)}
            className="shrink-0 text-xs font-bold text-primary bg-primary/10 px-3 py-2 rounded-xl tap-scale"
          >
            Coba Lagi
          </button>
        </div>
      )}

      <div className="bg-card rounded-3xl p-6 space-y-5 border border-border shadow-sm">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10">
            <Headphones size={36} className="text-primary" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-foreground">
              Butuh Bantuan?
            </h3>
            <p className="text-muted-foreground text-sm mt-1">
              Minta bantuan pelayan kapan saja. Pilih kebutuhanmu di bawah.
            </p>
          </div>
        </div>
        <CallWaiterButton />
      </div>

      <div className="space-y-3">
        <h3 className="font-bold text-foreground">
          Riwayat Permintaan
        </h3>
        {loading ? (
          <div className="text-center py-12">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-muted-foreground text-sm mt-3">
              Memuat permintaan...
            </p>
          </div>
        ) : allRequests.length === 0 ? (
          loadError ? null : (
            <div className="text-center py-12">
              <p className="text-4xl mb-3">✨</p>
              <p className="text-muted-foreground text-sm">
                Belum ada permintaan.
              </p>
            </div>
          )
        ) : (
          allRequests.map((req) => {
            const st = statusStyle[req.status] || statusStyle.Pending;
            return (
              <div
                key={req.id}
                className="bg-card rounded-2xl p-4 border border-border shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">
                      {typeIcon[req.type] || "🧑‍🍳"}
                    </span>
                    <div>
                      <p className="font-bold text-sm text-foreground">
                        {req.type}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(req.createdAt, DEVICE_TIMEZONE)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold px-3 py-1.5 rounded-full whitespace-nowrap ${st.badge}`}
                  >
                    {st.label}
                  </span>
                </div>
                {req.notes && (
                  <p className="text-xs text-muted-foreground bg-muted rounded-xl px-3 py-2">
                    {req.notes}
                  </p>
                )}
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground/70 font-bold">
                  {req.requestNumber}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default WaiterPage;
