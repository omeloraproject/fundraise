import { copyOrder, emailOrder, savePayout, saveOrder, saveRefund } from "@/lib/club-orders";
import { isLive, stripeReady } from "@/lib/fundraise/checkout";
import { signedByStripe } from "@/lib/stripe-signature";

export const dynamic = "force-dynamic";

/**
 * POST /api/stripe/webhook
 * Stripe's message only tells us where to look. Amounts are always read back from Stripe.
 * A 500 makes Stripe send it again later, for up to three days.
 */
export async function POST(request: Request) {
  const body = await request.text();
  if (!signedByStripe(body, request.headers.get("stripe-signature"), process.env.STRIPE_WEBHOOK_SECRET)) return Response.json({ error: "Invalid signature" }, { status: 401 });
  const event = JSON.parse(body) as { type: string; livemode: boolean; data: { object: { id: string } } }, id = event.data.object.id;
  if (process.env.CLUBS_ENABLED !== "1" || !stripeReady() || event.livemode !== isLive()) return Response.json({ ignored: "not for this site" });
  try {
    if (event.type === "checkout.session.completed") {
      const order = await saveOrder(id);
      if (order) {
        // Neither should hold up the other. If one fails, Stripe sends this again and the one that worked isn't repeated.
        const done = await Promise.allSettled([copyOrder(order), emailOrder(order, new URL(request.url).origin)]);
        const failed = done.find((d) => d.status === "rejected");
        if (failed) throw failed.reason;
      }
      return Response.json({ order: order?.payment ?? null });
    }
    if (event.type === "refund.created" || event.type === "refund.updated") return Response.json({ refunded: await saveRefund(id) });
    if (event.type === "payout.paid" || event.type === "payout.reconciliation_completed") return Response.json({ settled: await savePayout(id) });
    return Response.json({ ignored: event.type });
  } catch (error) {
    console.error("[stripe webhook]", event.type, error instanceof Error ? error.message : error);
    return Response.json({ error: "Couldn't record that yet" }, { status: 500 });
  }
}
