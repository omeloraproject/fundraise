const BASE = (process.env.GIVEBUTTER_CHECKOUT_URL || "https://givebutter.com").replace(/\/$/, "");

/** Dollars from a link, like "5" or "12.50". Anything else is ignored, so a bad link still opens the form. */
export const presetAmount = (value: string | null) => (value && /^\d{1,5}(\.\d{1,2})?$/.test(value) && Number(value) > 0 ? value : null);

const stripeKey = () => process.env.STRIPE_SECRET_KEY ?? "";
export const isLive = () => /^(sk|rk)_live_/.test(stripeKey());
/** A test key never works on the live site. Pretend cards would show up there as real money. */
export const stripeReady = () => isLive() || (/^(sk|rk)_test_/.test(stripeKey()) && process.env.VERCEL_ENV !== "production");
/** Tickets and orders go through Stripe once its key is set, because it can open on the exact total. Gifts stay on Givebutter. */
export const usesStripe = (kind: string) => kind !== "donation" && stripeReady();

/** What the button says. The club picks the words in Bridge, which has the same rule. */
export const buttonFor = (f: { kind: string; buttonText?: string | null }) => f.buttonText?.trim() || (f.kind === "ticketed" ? "Get tickets" : "Order now");

/**
 * Where people pay on Givebutter. A gift can open with its amount filled in. Tickets and orders can't:
 * Givebutter has no link that picks items, so /donate opens the list of items right away.
 * Don't use /donate for gifts. It drops the amount.
 * `path` is the end of the page's address, which Bridge saves. The campaign's code alone is a dead link.
 */
export function checkoutUrl(kind: string, path: string, amount: string | null = null) {
  const page = `${BASE}/${encodeURIComponent(path)}`;
  return kind === "donation" ? (amount ? `${page}?amount=${amount}` : page) : `${page}/donate`;
}
