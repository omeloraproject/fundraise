import type { Prisma } from "@prisma/client";
import { orderLines, toCents } from "./club-money";

type Tx = Prisma.TransactionClient;
type Fields = Record<string, unknown>;
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Save a payment on a fundraiser made in Bridge. Does nothing for any other form. The ID is Givebutter's, so it can't be saved twice. */
export async function recordClubPayment(tx: Tx, { id, form, dollars, paid, data }: { id: string; form: string; dollars: number; paid: Fields; data: Fields }) {
  const f = form ? await tx.clubFundraiser.findUnique({ where: { givebutterId: form }, include: { items: true } }) : null;
  if (!f) return false;
  const money = toCents(dollars, paid.amount);
  if (!money) throw new Error(`Transaction ${id}: the event says ${dollars} but Givebutter says ${String(paid.amount)}`);
  const name = [text(data.first_name) || text(paid.first_name), text(data.last_name) || text(paid.last_name)].filter(Boolean).join(" ");
  // A club has to know who to hand an order to. Someone who only gives can stay anonymous.
  const hidden = f.kind === "donation" && data.anonymous === true;
  await tx.clubPayment.create({ data: {
    id, fundraiserId: f.id, buyerName: hidden ? "Anonymous" : name || "Someone", buyerEmail: hidden ? null : text(data.email).toLowerCase() || null,
    grossCents: money.gross, feeCents: money.of(paid.fee), method: text(paid.method) || null, paidAt: new Date(text(paid.created_at) || text(data.created_at) || Date.now()),
    lines: { create: orderLines(paid.line_items ?? data.line_items, f.items, money.of) },
  } });
  return true;
}

/** Take a refund off. Counts each refund once, and never more than was paid. */
export async function recordClubRefund(tx: Tx, id: string, refund: { refundId: string | null; dollars: number | null; full: boolean }) {
  const payment = await tx.clubPayment.findUnique({ where: { id }, include: { refunds: true } });
  if (!payment) return false;
  const refundId = refund.refundId ?? `${id}:refund`;
  if (payment.refunds.some((r) => r.id === refundId)) return true;
  const left = payment.grossCents - payment.refundedCents;
  const amountCents = Math.min(left, refund.full || refund.dollars === null ? left : Math.round(refund.dollars * 100));
  await tx.clubRefund.create({ data: { id: refundId, paymentId: id, amountCents } });
  await tx.clubPayment.update({ where: { id }, data: { refundedCents: payment.refundedCents + amountCents } });
  return true;
}
