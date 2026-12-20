/** A payment link is an invitation to remit, never confirmation that money was received. */
export function remittanceState({ net, submitted, cancelled, paymentUrl }: {
  net: number;
  submitted: boolean;
  cancelled: boolean;
  paymentUrl: string;
}) {
  if (cancelled) return "cancelled";
  if (submitted) return "submitted";
  if (!Number.isFinite(net) || net <= 0) return "nothing";
  return paymentUrl ? "ready" : "unavailable";
}
