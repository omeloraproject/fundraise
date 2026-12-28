import "server-only";
import { randomUUID } from "node:crypto";
import { describeFundraiser } from "@omelora/sunrise";
import { BRAND } from "@omelora/sunrise/brand";
import { Resend } from "resend";
import { createRecord, fetchAllDonations } from "@/lib/airtable";
import { fundraiserState, type getClubFundraiser } from "@/lib/club-fundraiser";
import { recordClubRefund } from "@/lib/club-payments";
import { takeOffRefund } from "@/lib/donation-refunds";
import { isLive } from "@/lib/fundraise/checkout";
import { orderEmail, stillTimeToEmail, wontEverSend } from "@/lib/fundraise/order-email";
import { fits, packLines, totalOf, unpackLines, type Line } from "@/lib/fundraise/order";
import { emailHtml, emailText } from "@/lib/magic-link-email";
import { prisma } from "@/lib/prisma";
import { createSession, expireSession, getPaymentMetadata, getPayout, getRefund, getSession, paymentsIn } from "@/lib/stripe";

type Fundraiser = NonNullable<Awaited<ReturnType<typeof getClubFundraiser>>>;
const MINUTE = 60_000;
/** Stripe's shortest checkout is 30 minutes. We hold the items a little longer, for a payment made in the last second. */
const OPEN = 31 * MINUTE, HOLD = 36 * MINUTE;
const heldFor = (rows: { lines: unknown }[]) => rows.flatMap((r) => r.lines as Line[]);

/** Someone went back to change their order. Close the old checkout so its items are free again. */
async function release(holdId: string, fundraiserId: string) {
  const hold = await prisma.clubCheckout.findFirst({ where: { id: holdId, fundraiserId } });
  if (!hold) return;
  // Stripe refuses if it was just paid. Then the items really are taken, so the hold stays.
  if (hold.sessionId) try { await expireSession(hold.sessionId); } catch { return; }
  await prisma.clubCheckout.deleteMany({ where: { id: hold.id } });
}

/** Set the items aside, then open a Stripe checkout for the exact total. Prices come from our database, never from the link. */
export async function startOrder(f: Fundraiser, cart: Line[], page: string, previous?: string): Promise<{ url: string; hold: string } | "closed" | "short"> {
  if (previous) await release(previous, f.id);
  const hold = randomUUID(), now = Date.now();
  const taken = await prisma.$transaction(async (tx) => {
    // One order at a time per fundraiser, so two people can't both get the last one.
    await tx.$queryRaw`SELECT "id" FROM "ClubFundraiser" WHERE "id" = ${f.id} FOR UPDATE`;
    const fresh = await tx.clubFundraiser.findUnique({ where: { id: f.id }, include: { items: true, checkouts: { where: { expiresAt: { gt: new Date(now) } } }, payments: { select: { grossCents: true, refundedCents: true, lines: { select: { itemId: true, quantity: true } } } } } });
    if (!fresh || fresh.status !== "published") return "closed" as const;
    const { state, items } = fundraiserState(fresh);
    if (state !== "open") return "closed" as const;
    if (!fits(cart, items, heldFor(fresh.checkouts))) return "short" as const;
    await tx.clubCheckout.create({ data: { id: hold, fundraiserId: f.id, lines: cart, expiresAt: new Date(now + HOLD) } });
    return cart.map((l) => { const item = items.find((i) => i.id === l.itemId)!; return { itemId: item.id, quantity: l.quantity, cents: item.priceCents, name: item.name }; });
  });
  if (typeof taken === "string") return taken;
  try {
    const metadata = { fundraiser: f.id, hold, lines: packLines(taken) };
    const session = await createSession({
      mode: "payment", payment_method_types: ["card"],
      // Link adds bank payments and Klarna loans, even to a card-only checkout. Apple Pay and Google Pay still work.
      wallet_options: { link: { display: "never" } },
      expires_at: Math.floor((now + OPEN) / 1000), success_url: `${page}/thanks?order={CHECKOUT_SESSION_ID}`, cancel_url: page,
      line_items: taken.map((l) => ({ quantity: l.quantity, price_data: { currency: "usd", unit_amount: l.cents, product_data: { name: l.name } } })),
      // The card can be a parent's, so ask whose order it is.
      custom_fields: [{ key: "name", type: "text", label: { type: "custom", custom: f.kind === "ticketed" ? "Name for the tickets" : "Name for the order" }, text: { maximum_length: 80 } }],
      submit_type: "pay", metadata,
      // Wait for Stripe's fee, which newer API versions leave blank at first. An order isn't saved without it.
      payment_intent_data: { capture_method: "automatic", description: `${f.teamName}: ${f.title}`.slice(0, 200), metadata: { fundraiser: f.id } },
    }, hold);
    if (!session?.url) throw new Error("Stripe didn't return a checkout");
    await prisma.clubCheckout.update({ where: { id: hold }, data: { sessionId: session.id } });
    return { url: session.url, hold };
  } catch (error) {
    await prisma.clubCheckout.deleteMany({ where: { id: hold } });
    throw error;
  }
}

/** Save a paid order. Stripe's message and the thank-you page both call this, and the payment's ID keeps it to one. Null if it isn't paid or isn't ours. */
export async function saveOrder(sessionId: string) {
  if (!/^cs_\w+$/.test(sessionId)) return null;
  const s = await getSession(sessionId), pay = s?.payment_intent, charge = pay?.latest_charge;
  if (!s || s.payment_status !== "paid" || s.livemode !== isLive() || !s.metadata.fundraiser || !pay) return null;
  const f = await prisma.clubFundraiser.findUnique({ where: { id: s.metadata.fundraiser }, include: { items: true } });
  if (!f) throw new Error(`Order ${s.id} is for a fundraiser we don't have`);
  const lines = unpackLines(s.metadata.lines), fee = charge && typeof charge.balance_transaction === "object" ? charge.balance_transaction?.fee : undefined;
  if (!lines.length || totalOf(lines) !== s.amount_total) throw new Error(`Order ${s.id}: the items come to ${totalOf(lines)} but Stripe took ${s.amount_total}`);
  if (fee === undefined) throw new Error(`Order ${s.id}: Stripe hasn't worked out its fee yet`);
  const name = s.custom_fields?.find((x) => x.key === "name")?.text?.value?.trim() || s.customer_details?.name?.trim() || "Someone", email = s.customer_details?.email?.trim().toLowerCase() || null;
  const named = lines.map((l) => ({ ...l, name: f.items.find((i) => i.id === l.itemId)?.name ?? "Item" }));
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${pay.id}))`;
    if (!(await tx.clubPayment.findUnique({ where: { id: pay.id } }))) await tx.clubPayment.create({ data: {
      id: pay.id, fundraiserId: f.id, buyerName: name, buyerEmail: email, grossCents: s.amount_total, feeCents: fee, method: charge?.payment_method_details?.card?.wallet?.type ?? charge?.payment_method_details?.type ?? "card", paidAt: new Date(pay.created * 1000),
      lines: { create: named.map((l) => ({ itemId: f.items.some((i) => i.id === l.itemId) ? l.itemId : null, name: l.name, quantity: l.quantity, totalCents: l.quantity * l.cents })) },
    } });
    if (s.metadata.hold) await tx.clubCheckout.deleteMany({ where: { id: s.metadata.hold } });
  });
  return { fundraiser: f, session: s.id, payment: pay.id, name, email, totalCents: s.amount_total, paidAt: new Date(pay.created * 1000), lines: named };
}

/** Email the buyer their order. Only Stripe's message calls this, and the payment's ID keeps a repeat from sending twice. Throws if it's worth trying again. */
export async function emailOrder(o: NonNullable<Awaited<ReturnType<typeof saveOrder>>>, origin: string) {
  if (!o.email || !stillTimeToEmail(o.paidAt)) return;
  const f = o.fundraiser, { facts } = describeFundraiser({ ...f, orderDeadline: null, contactEmail: BRAND.email, items: [], collectedCents: 0, supporters: 0 });
  const email = orderEmail({ name: o.name, club: f.teamName, title: f.title, kind: f.kind, totalCents: o.totalCents, lines: o.lines, facts: facts.flatMap(({ label, value }) => typeof value === "string" ? [{ label, value }] : []), url: `${origin}/give/${encodeURIComponent(f.slug ?? "")}/thanks?order=${o.session}` });
  const mail = { from: `${BRAND.name} <team@omelora.org>`, to: o.email, subject: email.title, html: emailHtml(email), text: emailText(email) }, once = `order-${o.payment}`;
  // In the sandbox it goes to a local inbox instead of a person.
  if (process.env.SANDBOX_MAIL_URL && process.env.NODE_ENV !== "production") {
    await fetch(process.env.SANDBOX_MAIL_URL, { method: "POST", body: JSON.stringify({ ...mail, once }) });
    return;
  }
  if (!process.env.RESEND_API_KEY) throw new Error("Email isn't set up: RESEND_API_KEY is missing");
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({ ...mail, replyTo: BRAND.email }, { idempotencyKey: once });
  if (error && !wontEverSend(error.statusCode)) throw new Error(`Order email failed: ${error.message}`);
  if (error) console.error("[order email]", o.payment, error.name);
}

/** One at a time, because Airtable can't refuse a second copy by itself. */
const airtableTurn = <T>(work: (tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0]) => Promise<T>) => prisma.$transaction(async (tx) => {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('fundraise:donations'))`;
  return work(tx);
}, { timeout: 60_000, maxWait: 10_000 });

/** Copy the order to Airtable, where the project's total comes from. */
export async function copyOrder(o: NonNullable<Awaited<ReturnType<typeof saveOrder>>>) {
  await airtableTurn(async () => {
    if ((await fetchAllDonations()).some((d) => d.transactionId === o.payment)) return;
    await createRecord("Donations", {
      Value: o.totalCents / 100, Status: "Verified", Source: "Stripe", "Donation Date": o.paidAt.toISOString(), "Donor Name": o.name, ...(o.email ? { "Donor Email": o.email } : {}),
      // The column is named for Givebutter. Stripe's IDs start with pi_, so they can't be mixed up.
      "Givebutter Transaction ID": o.payment, "Linked Project": [o.fundraiser.projectId], ...(o.fundraiser.airtableId ? { "Linked Team Project": [o.fundraiser.airtableId] } : {}),
    }, { typecast: true });
  });
}

export async function saveRefund(refundId: string) {
  const r = await getRefund(refundId);
  if (!r?.payment_intent || r.status !== "succeeded") return false;
  const id = r.payment_intent;
  return airtableTurn(async (tx) => {
    if (!(await recordClubRefund(tx, id, { refundId: r.id, dollars: r.amount / 100, full: false }))) {
      // The payment's own message may still be on its way. Failing makes Stripe send this one again.
      if ((await getPaymentMetadata(id)).fundraiser) throw new Error(`Refund for ${id} came before the payment`);
      return false;
    }
    const donations = (await fetchAllDonations()).filter((d) => d.transactionId === id);
    if (!donations.length) throw new Error(`Refund for ${id} came before its Airtable copy`);
    await takeOffRefund(donations, { id: r.id, dollars: r.amount / 100, full: false });
    return true;
  });
}

/** The money reached Hack Club's account. */
export async function savePayout(payoutId: string) {
  const p = await getPayout(payoutId);
  if (p?.status !== "paid" || p.reconciliation_status !== "completed") return 0;
  const ids = await paymentsIn(p.id);
  return (await prisma.clubPayment.updateMany({ where: { id: { in: ids }, settledAt: null }, data: { payoutId: p.id, settledAt: new Date(p.arrival_date * 1000) } })).count;
}
