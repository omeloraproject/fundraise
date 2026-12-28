/** What someone picked, with no database or Stripe so tests can run it. */
export const MOST = 20;
export type Line = { itemId: string; quantity: number };
export type Sold = { itemId: string; quantity: number; cents: number };

/**
 * Reads ?i=1.2&i=2.1 from a link: two of the first item, one of the second. Items can't change once a page is live, so
 * their place in the list is enough, and a short link makes a code that scans from further away. Anything odd is dropped.
 */
export function readCart(params: URLSearchParams, items: { id: string }[]): Line[] {
  const cart = new Map<string, number>();
  for (const raw of params.getAll("i")) {
    const [, place, n] = /^(\d{1,3})\.(\d{1,2})$/.exec(raw) ?? [], item = items[Number(place) - 1], quantity = Number(n);
    if (item && quantity > 0) cart.set(item.id, Math.min(MOST, quantity));
  }
  return [...cart].map(([itemId, quantity]) => ({ itemId, quantity }));
}
export const cartQuery = (items: { id: string }[], picked: Record<string, number>) => items.flatMap((item, n) => picked[item.id] > 0 ? [`i=${n + 1}.${picked[item.id]}`] : []).join("&");

/** How many are left once other people's open checkouts are set aside. Null means there's no limit. */
export const leftOf = (item: { id: string; quantity: number | null; sold: number }, held: Line[]) =>
  item.quantity === null ? null : Math.max(0, item.quantity - item.sold - held.filter((h) => h.itemId === item.id).reduce((n, h) => n + h.quantity, 0));
export const fits = (cart: Line[], items: { id: string; quantity: number | null; sold: number }[], held: Line[]) =>
  cart.every((l) => { const item = items.find((i) => i.id === l.itemId), left = item && leftOf(item, held); return item && (left === null || left! >= l.quantity); });

/** Stripe keeps the order with the payment. A note there holds 500 letters, so each line stays short. */
export const packLines = (lines: Sold[]) => lines.map((l) => `${l.itemId}.${l.quantity}.${l.cents}`).join(",");
export function unpackLines(note: string | undefined): Sold[] {
  return (note ?? "").split(",").filter(Boolean).map((part) => { const [itemId, quantity, cents] = part.split("."); return { itemId, quantity: Number(quantity), cents: Number(cents) }; });
}
export const totalOf = (lines: Sold[]) => lines.reduce((n, l) => n + l.quantity * l.cents, 0);
