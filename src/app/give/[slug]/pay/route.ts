import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getClubFundraiser } from "@/lib/club-fundraiser";
import { startOrder } from "@/lib/club-orders";
import { checkoutUrl, presetAmount, usesStripe } from "@/lib/fundraise/checkout";
import { readCart } from "@/lib/fundraise/order";

/** The button and the QR code both come here, so an old code on a screen never opens a checkout that has closed. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, f = await getClubFundraiser(slug), url = new URL(request.url), page = `/give/${encodeURIComponent(slug)}`;
  if (f?.state !== "open") redirect(page);
  if (!usesStripe(f.kind)) redirect(f.givebutterPath ? checkoutUrl(f.kind, f.givebutterPath, presetAmount(url.searchParams.get("amount"))) : page);

  const cart = readCart(url.searchParams, f.items);
  if (!cart.length) redirect(page);
  const jar = await cookies(), name = `order_${f.id}`;
  const order = await startOrder(f, cart, url.origin + page, jar.get(name)?.value).catch((error) => { console.error("[order]", f.id, error instanceof Error ? error.message : error); return "failed" as const; });
  if (typeof order === "string") redirect(order === "closed" ? page : `${page}?order=${order}`);
  jar.set(name, order.hold, { httpOnly: true, sameSite: "lax", secure: url.protocol === "https:", path: page, maxAge: 36 * 60 });
  redirect(order.url);
}
