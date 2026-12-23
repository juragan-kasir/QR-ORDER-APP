const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** "hari ini 10.00", "besok 10.00", "Senin 10.00"; null kalau jadwalnya tidak diketahui. */
export function nextOpenLabel(iso: string | null | undefined, now = new Date()): string | null {
  if (!iso) return null;
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return null;
  const time = at.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const day =
    dayKey(at) === dayKey(now)
      ? "hari ini"
      : dayKey(at) === dayKey(tomorrow)
        ? "besok"
        : at.toLocaleDateString("id-ID", { weekday: "long" });
  return `${day} ${time}`;
}
