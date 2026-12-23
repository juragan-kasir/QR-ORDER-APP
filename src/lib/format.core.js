// Satu-satunya lapisan format uang / qty / tanggal / jam (UI-D4).
// Ditulis sebagai JS biasa + format.core.d.ts supaya bisa dijalankan
// `node --test` tanpa transpiler; `lib/format.ts` adalah pintu masuk bertipe
// yang disalin ke tiap app. Jangan ganti ke TS murni tanpa memastikan test
// di Node 20 tetap jalan.

export const DEFAULT_TIMEZONE = "Asia/Jakarta";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const rupiahFormatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const qtyFormatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 4 });

const dateFormatters = new Map();
const timeFormatters = new Map();

const dateFormatter = (timeZone) => {
  let formatter = dateFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("id-ID", {
      timeZone,
      day: "numeric",
      month: "short",
      year: "numeric"
    });
    dateFormatters.set(timeZone, formatter);
  }
  return formatter;
};

const timeFormatter = (timeZone) => {
  let formatter = timeFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("id-ID", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    });
    timeFormatters.set(timeZone, formatter);
  }
  return formatter;
};

const toDate = (value) => {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** `12500` → `Rp 12.500` (spasi biasa, tanpa desimal). Negatif → `-Rp 12.500`. */
export const formatRupiah = (amount) => {
  const value = Number(amount);
  const rounded = Number.isFinite(value) ? Math.round(value) : 0;
  const sign = rounded < 0 ? "-" : "";
  return `${sign}Rp ${rupiahFormatter.format(Math.abs(rounded))}`;
};

/** `48, "pcs"` → `48 pcs`; `1.25, "kg"` → `1,25 kg` (maks 4 desimal). */
export const formatQty = (value, unit) => {
  const number = Number(value);
  const base = Number.isFinite(number) ? qtyFormatter.format(number) : "0";
  return unit ? `${base} ${unit}` : base;
};

/** `2026-12-11T20:40:00Z` di Asia/Jakarta → `12 Des 2026`. */
export const formatDate = (value, timeZone = DEFAULT_TIMEZONE) => {
  if (typeof value === "string" && DATE_ONLY.test(value.trim())) {
    const date = toDate(`${value.trim()}T00:00:00Z`);
    return date ? dateFormatter("UTC").format(date) : "";
  }
  const date = toDate(value);
  return date ? dateFormatter(timeZone).format(date) : "";
};

/** `2026-12-11T20:40:00Z` di Asia/Jakarta → `03.40`. */
export const formatTime = (value, timeZone = DEFAULT_TIMEZONE) => {
  const date = toDate(value);
  return date ? timeFormatter(timeZone).format(date) : "";
};

/** `2026-12-11T20:40:00Z` di Asia/Jakarta → `12 Des 2026, 03.40`. */
export const formatDateTime = (value, timeZone = DEFAULT_TIMEZONE) => {
  const date = formatDate(value, timeZone);
  const time = formatTime(value, timeZone);
  return date && time ? `${date}, ${time}` : date || time;
};
