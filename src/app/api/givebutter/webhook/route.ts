import { getTransaction } from "@/lib/givebutter-api";
import { links } from "@/lib/fundraise/project-data";
import { prisma } from "@/lib/prisma";
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createDonation, createRecord, fetchAllDonations, listAllRecords, updateDonation } from "@/lib/airtable";
import { recordClubPayment, recordClubRefund } from "@/lib/club-payments";
import { pickPendingMatch, type ConfirmedTransaction } from "@/lib/donationMatching";

export const dynamic = "force-dynamic";

/** Givebutter sends the webhook's signing secret in the "Signature" header. */
function signatureIsValid(header: string | null): boolean {
  const secret = process.env.GIVEBUTTER_WEBHOOK_SECRET;
  if (!secret || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

const FAILED = ["failed", "cancelled", "canceled", "voided"];

/** Which Givebutter form a payment was made on. */
const formId = (t: Record<string, unknown>) =>
  String((t.campaign as Record<string, unknown> | undefined)?.id ?? t.campaign_id ?? "");

/** The club a Givebutter form belongs to. */
const findClub = async (form: string) =>
  (await listAllRecords<Record<string, unknown>>("Team Fundraisers")).find((f) => f.fields["Givebutter Campaign ID"] === form);

type Payload = { event?: string; type?: string; data?: Record<string, unknown> };

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null);

/**
 * POST /api/givebutter/webhook
 * transaction.succeeded: credit the club whose form was used. Otherwise confirm the
 *   matching project order, or record an uncredited gift so none is lost.
 * refund.created: take the refunded money back off.
 */
export async function POST(request: Request) {
  if (!signatureIsValid(request.headers.get("signature"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: Payload;
  try {
    payload = (await request.json()) as Payload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const event = payload.event ?? payload.type ?? "";
  const data = payload.data ?? {};

  try {
    return await prisma.$transaction(async tx=>{
    const lock="fundraise:givebutter-webhook:v1";
    await tx.$executeRaw`INSERT INTO "FundraiseRegistrationLock" ("key","updatedAt") VALUES (${lock},NOW()) ON CONFLICT ("key") DO NOTHING`;
    await tx.$queryRaw`SELECT "key" FROM "FundraiseRegistrationLock" WHERE "key"=${lock} FOR UPDATE`;
    const donations = await fetchAllDonations();

    if (event === "transaction.succeeded") {
      const id = str(data.id);
      // Live webhooks send dollars (a $1 gift arrives as 1), though the docs say cents.
      const amount = num(data.amount);
      if (!id || amount === null) return NextResponse.json({ error: "Missing transaction id or amount" }, { status: 400 });

      // Fundraisers made in Bridge also get the order and the fee. Before the check below, so a retry
      // after a half-finished delivery still fills in whichever part is missing.
      if (process.env.CLUBS_ENABLED === "1" && !(await tx.clubPayment.findUnique({ where: { id } }))) {
        const paid = await getTransaction(id);
        if (paid && !FAILED.includes(String(paid.status ?? "").toLowerCase())) await recordClubPayment(tx, { id, form: formId(paid) || formId(data), dollars: amount, paid, data });
      }

      // Givebutter retries deliveries; a transaction is recorded once.
      if (donations.some((d) => d.transactionId === id)) return NextResponse.json({ ok: true, duplicate: true });

      // Ask Givebutter about the payment, so a test event or a forged request never counts.
      // Without GIVEBUTTER_API_KEY this throws, and Givebutter tries again later.
      const paid = await getTransaction(id);
      if (!paid || FAILED.includes(String(paid.status ?? "").toLowerCase())) {
        return NextResponse.json({ ok: true, ignored: "not a real Givebutter transaction" });
      }

      // Each club has its own form, so the form says whose gift this is.
      const form = formId(paid) || formId(data);
      const club = form ? await findClub(form) : undefined;
      if (club) {
        // Givebutter's answer has to agree with the event, in dollars or in cents.
        const confirmed = num(paid.amount);
        if (confirmed === null || ![amount, amount * 100].some((a) => Math.abs(a - confirmed) < 0.005)) {
          throw new Error(`Transaction ${id}: the event says ${amount} but Givebutter says ${confirmed}`);
        }
        const email = str(data.email)?.toLowerCase();
        const space = str((data.giving_space as Record<string, unknown> | null)?.name);
        const hidden = data.anonymous === true || /^anonymous/i.test(space ?? "");
        await createRecord("Donations", {
          Value: amount,
          Status: "Verified",
          Source: "Givebutter",
          "Donation Date": str(data.created_at) ?? new Date().toISOString(),
          "Donor Name": hidden ? "Anonymous" : [str(data.first_name), str(data.last_name)].filter(Boolean).join(" ") || "Someone",
          ...(email ? { "Donor Email": email } : {}),
          "Givebutter Transaction ID": id,
          "Givebutter Campaign ID": form,
          "Linked Project": links(club.fields["Linked Project"]),
          "Linked Team Project": [club.id],
        }, { typecast: true });
        return NextResponse.json({ ok: true, club: club.id });
      }

      const campaignFilter = process.env.GIVEBUTTER_CAMPAIGN_ID;
      if (campaignFilter && form !== campaignFilter) {
        return NextResponse.json({ ok: true, ignored: "other campaign" });
      }

      const donor = (data.donor ?? {}) as Record<string, unknown>;
      const anonymous = data.anonymous === true;
      const donorName = anonymous ? "Anonymous" : [str(donor.first_name), str(donor.last_name)].filter(Boolean).join(" ") || undefined;
      const txn: ConfirmedTransaction = {
        id,
        // Gross includes fees the donor chose to cover. Never also read the amount as
        // cents: a $100 gift would then look like $1 and could match the wrong gift.
        amounts: [amount, num(data.gross_amount)].filter((v): v is number => v !== null && v > 0),
        donorEmail: str(donor.email)?.toLowerCase() ?? null,
        createdAt: str(data.created_at) ?? new Date().toISOString(),
      };

      const match = pickPendingMatch(donations, txn);
      if (match) {
        await updateDonation(match.id, {
          Status: "Verified",
          "Givebutter Transaction ID": id,
          ...(donorName ? { "Donor Name": donorName } : {}),
          ...(txn.donorEmail ? { "Donor Email": txn.donorEmail } : {}),
        });
        return NextResponse.json({ ok: true, matched: match.id });
      }

      // A real gift that isn't for a club or a project order: keep it, uncredited.
      const created = await createDonation({
        value: amount,
        donorName,
        comment: str(data.note) ?? undefined,
        status: "Verified",
        slug: "",
        donationDate: txn.createdAt,
        donorEmail: txn.donorEmail ?? undefined,
        transactionId: id,
        source: "Givebutter",
      });
      return NextResponse.json({ ok: true, unattributed: created.id });
    }

    if (event === "refund.created") {
      const transaction = (data.transaction ?? {}) as Record<string, unknown>;
      const id = str(data.transaction_id) ?? str(transaction.id);
      if (id && process.env.CLUBS_ENABLED === "1") await recordClubRefund(tx, id, { refundId: str(data.id), dollars: num(data.amount), full: String(data.type ?? "").toLowerCase() === "full" });
      const saved = id ? donations.filter((d) => d.transactionId === id) : [];
      if (id && !saved.length) {
        // If the gift was to a club, its own event just hasn't arrived. Givebutter will try again.
        const form = formId((await getTransaction(id)) ?? {});
        if (form && (await findClub(form))) throw new Error(`Refund for ${id} came before the gift`);
        return NextResponse.json({ ok: true, ignored: "not a gift we have" });
      }

      const refundId = str(data.id) ?? "";
      const amount = num(data.amount);
      for (const donation of saved) {
        const note = `Refund ${refundId}`;
        if (donation.status === "Refunded" || (refundId && donation.comment?.includes(note))) continue;
        const partial = String(data.type ?? "").toLowerCase() !== "full" && amount !== null && amount > 0 && amount < donation.value;
        await updateDonation(donation.id, partial ? {
          Value: Math.round((donation.value - amount) * 100) / 100,
          Comment: [donation.comment, `${note}: $${amount} of $${donation.value} given back.`].filter(Boolean).join("\n"),
        } : { "Refunded At": new Date().toISOString() });
      }
      return NextResponse.json({ ok: true, refunded: saved.map((d) => d.id) });
    }

    return NextResponse.json({ ok: true, ignored: event || "unknown event" });
    },{timeout:120000,maxWait:10000});
  } catch (error) {
    console.error("[givebutter webhook]", error instanceof Error ? error.message : error);
    // A 500 makes Givebutter retry later, which is what we want for Airtable outages.
    return NextResponse.json({ error: "Failed to record the transaction" }, { status: 500 });
  }
}
