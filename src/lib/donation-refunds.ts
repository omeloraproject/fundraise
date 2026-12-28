import { updateDonation, type fetchAllDonations } from "@/lib/airtable";

type Saved = Awaited<ReturnType<typeof fetchAllDonations>>;
/** Take a refund off its Airtable donations, once. Part of a gift lowers the amount. All of it marks the gift refunded. */
export async function takeOffRefund(saved: Saved, refund: { id: string; dollars: number | null; full: boolean }) {
  for (const donation of saved) {
    const note = `Refund ${refund.id}`, amount = refund.dollars;
    if (donation.status === "Refunded" || (refund.id && donation.comment?.includes(note))) continue;
    const partial = !refund.full && amount !== null && amount > 0 && amount < donation.value;
    await updateDonation(donation.id, partial ? {
      Value: Math.round((donation.value - amount) * 100) / 100,
      Comment: [donation.comment, `${note}: $${amount} of $${donation.value} given back.`].filter(Boolean).join("\n"),
    } : { "Refunded At": new Date().toISOString() });
  }
}
