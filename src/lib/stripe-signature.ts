import { createHmac, timingSafeEqual } from "node:crypto";

/** Checks Stripe's "Stripe-Signature" header against the exact body it signed. Older than five minutes is refused, so a copied message can't be replayed. */
export function signedByStripe(body: string, header: string | null, secret: string | undefined, now = Date.now()) {
  if (!header || !secret) return false;
  const parts = header.split(",").map((p) => p.trim().split("=", 2) as [string, string]);
  const time = parts.find(([k]) => k === "t")?.[1] ?? "";
  if (!/^\d+$/.test(time) || Math.abs(now / 1000 - Number(time)) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${time}.${body}`).digest();
  return parts.some(([k, v]) => { if (k !== "v1") return false; const given = Buffer.from(v ?? "", "hex"); return given.length === expected.length && timingSafeEqual(given, expected); });
}

/** Stripe's API takes forms, with nested values written like line_items[0][quantity]. */
export function toForm(value: unknown, name = "", form = new URLSearchParams()) {
  if (value === undefined || value === null) return form;
  if (typeof value === "object") for (const [k, v] of Object.entries(value)) toForm(v, name ? `${name}[${k}]` : k, form);
  else form.append(name, String(value));
  return form;
}
