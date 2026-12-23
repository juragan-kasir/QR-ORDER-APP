import React from "react";
import { Clock } from "lucide-react";
import type { StoreConfig } from "../services/storeService";
import { nextOpenLabel } from "../utils/storeHours";

interface Props {
  config: Pick<StoreConfig, "storeIsOpen" | "nextOpenAt"> | null;
  onRecheck?: () => void;
}

/** FL-09: alasan pesanan belum bisa dibuat dan kapan outlet buka lagi. */
const StoreClosedNotice: React.FC<Props> = ({ config, onRecheck }) => {
  if (config?.storeIsOpen !== false) return null;
  const opens = nextOpenLabel(config.nextOpenAt);
  return (
    <div
      role="status"
      className="bg-warning/10 text-warning text-sm px-4 py-3 rounded-2xl font-medium flex items-start gap-2"
    >
      <Clock size={16} className="mt-0.5 shrink-0" />
      <div className="space-y-2">
        <p>
          Outlet sedang tutup{opens ? `, buka lagi ${opens}` : ""}. Kamu tetap bisa melihat menu,
          tetapi pesanan baru belum dapat dibuat.
        </p>
        {onRecheck && (
          <button type="button" onClick={onRecheck} className="font-bold underline">
            Cek lagi
          </button>
        )}
      </div>
    </div>
  );
};

export default StoreClosedNotice;
