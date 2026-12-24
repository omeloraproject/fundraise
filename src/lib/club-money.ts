/** Rules for reading Givebutter's amounts, with no database so tests can run them. */
const num = (v: unknown) => { const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN; return Number.isFinite(n) ? n : null; };

/**
 * Events send dollars. The API has sent dollars and is documented as cents, so compare the two to learn which it is.
 * Null when they don't agree, which means the payment shouldn't be trusted.
 */
export function toCents(dollars: number, confirmed: unknown) {
  const api = num(confirmed);
  if (api === null) return null;
  const inDollars = Math.abs(api - dollars) < 0.005;
  if (!inDollars && Math.abs(api - dollars * 100) >= 0.5) return null;
  return { gross: Math.round(dollars * 100), of: (v: unknown) => { const n = num(v); return n === null ? 0 : Math.round(inDollars ? n * 100 : n); } };
}

const same = (s: unknown) => String(s ?? "").trim().toLowerCase().replace(/\s+/g, " ");
/** What was bought, matched to our items by Givebutter's ID or by name. Extra gifts and tips aren't orders. */
export function orderLines(raw: unknown, items: { id: string; name: string; givebutterItemId: string | null }[], cents: (v: unknown) => number) {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((line: Record<string, unknown>) => {
    const item = items.find((i) => i.givebutterItemId && [line.item_id, line.ticket_id, line.id].some((v) => String(v ?? "") === i.givebutterItemId)) ?? items.find((i) => same(i.name) === same(line.description ?? line.name));
    if (!item) return [];
    const quantity = Math.max(1, Math.round(num(line.quantity) ?? 1));
    return [{ itemId: item.id, name: item.name, quantity, totalCents: cents(line.total) || cents(line.price) * quantity }];
  });
}
