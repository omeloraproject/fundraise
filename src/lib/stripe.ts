import "server-only";
import { stripeReady } from "./fundraise/checkout";
import { toForm } from "./stripe-signature";

const API = process.env.STRIPE_API_URL || "https://api.stripe.com";
const key = () => process.env.STRIPE_SECRET_KEY ?? "";

type Json = Record<string, unknown>;
async function call<T>(method: "GET" | "POST", path: string, params?: Json, once?: string): Promise<T | null> {
  if (!stripeReady()) throw new Error("Stripe isn't connected: STRIPE_SECRET_KEY is missing, or it's a test key on the live site");
  const form = toForm(params ?? {});
  const res = await fetch(`${API}/v1${path}${method === "GET" && form.size ? `?${form}` : ""}`, {
    method, cache: "no-store", signal: AbortSignal.timeout(20_000), body: method === "POST" ? form : undefined,
    headers: { Authorization: `Bearer ${key()}`, "Stripe-Version": "2024-09-30.acacia", ...(once ? { "Idempotency-Key": once } : {}) },
  });
  if (res.status === 404) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Stripe ${method} ${path} failed (${res.status}): ${String(body?.error?.message ?? "").slice(0, 300)}`);
  return body as T;
}

export type Charge = { object: string; id: string; payment_intent: string | null; payment_method_details?: { type?: string; card?: { wallet?: { type?: string } | null } }; balance_transaction: { fee: number } | string | null };
export type Session = {
  id: string; url: string | null; status: string; payment_status: string; livemode: boolean; amount_total: number; created: number; metadata: Record<string, string>;
  customer_details: { email: string | null; name: string | null } | null; custom_fields?: { key: string; text?: { value: string | null } }[];
  payment_intent: { id: string; created: number; latest_charge: Charge | null } | null;
};
export type Refund = { id: string; amount: number; status: string; payment_intent: string | null };
export type Payout = { id: string; status: string; arrival_date: number; reconciliation_status?: string };

export const createSession = (params: Json, once: string) => call<Session>("POST", "/checkout/sessions", params, once);
export const expireSession = (id: string) => call<Session>("POST", `/checkout/sessions/${encodeURIComponent(id)}/expire`);
export const getSession = (id: string) => call<Session>("GET", `/checkout/sessions/${encodeURIComponent(id)}`, { expand: ["payment_intent.latest_charge.balance_transaction"] });
export const getRefund = (id: string) => call<Refund>("GET", `/refunds/${encodeURIComponent(id)}`);
export const getPayout = (id: string) => call<Payout>("GET", `/payouts/${encodeURIComponent(id)}`);
export const getPaymentMetadata = async (id: string) => (await call<{ metadata: Record<string, string> }>("GET", `/payment_intents/${encodeURIComponent(id)}`))?.metadata ?? {};

/** Every payment inside one payout. */
export async function paymentsIn(payoutId: string) {
  const ids: string[] = [];
  for (let after: string | undefined; ;) {
    const page = await call<{ has_more: boolean; data: { id: string; source: Charge | string | null }[] }>("GET", "/balance_transactions", { payout: payoutId, limit: 100, expand: ["data.source"], starting_after: after });
    for (const { source } of page?.data ?? []) if (source && typeof source === "object" && source.object === "charge" && source.payment_intent) ids.push(source.payment_intent);
    if (!page?.has_more || !page.data.length) return ids;
    after = page.data[page.data.length - 1].id;
  }
}
