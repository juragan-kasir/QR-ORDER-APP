// Nama pemesan diingat di HP pelanggan sendiri (localStorage) supaya kunjungan
// berikutnya tidak perlu mengetik ulang. Hanya prefill: tidak dikirim ke mana pun
// selain lewat checkout seperti biasa, dan tidak membuka manfaat member (DR-16).
const KEY = "bisamakan-customer-name";

export const readRememberedName = (): string => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};

export const rememberName = (name: string) => {
  try {
    if (name.trim()) localStorage.setItem(KEY, name.trim());
    else localStorage.removeItem(KEY);
  } catch {
    // mode privat / penyimpanan diblokir: abaikan
  }
};
