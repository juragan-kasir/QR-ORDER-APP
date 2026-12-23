// Pintu masuk bertipe untuk app. Implementasi ada di format.core.js supaya
// test kit bisa dijalankan `node --test` tanpa transpiler (Node 20).
export {
  DEFAULT_TIMEZONE,
  formatRupiah,
  formatQty,
  formatDate,
  formatTime,
  formatDateTime
} from "./format.core.js";
