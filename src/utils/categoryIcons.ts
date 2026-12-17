const CATEGORY_ICONS: ReadonlyArray<readonly [string, string]> = [
  ["Makanan", "🍚"],
  ["Minuman", "🥤"],
  ["Dessert", "🍰"],
  ["Snack", "🍟"],
  ["Special", "⭐"],
];

export function categoryIcon(category?: string | null): string {
  return CATEGORY_ICONS.find(([key]) => key === category)?.[1] ?? "🍽️";
}
