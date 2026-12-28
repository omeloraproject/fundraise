import type { Email } from "../magic-link-email";

type Order = {
  name: string; club: string; title: string; kind: string; totalCents: number; url: string;
  lines: { name: string; quantity: number; cents: number }[]; facts: { label: string; value: string }[];
};
const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

/** What a buyer gets once they've paid: what they bought, what it cost, and when and where to be. */
export function orderEmail(o: Order): Email {
  const tickets = o.kind === "ticketed", club = oneLine(o.club), title = oneLine(o.title);
  return {
    title: `Your ${tickets ? "tickets" : "order"}: ${title}`,
    preview: `${dollars(o.totalCents)} paid to support ${club}.`,
    heading: `Thank you, ${oneLine(o.name).split(" ")[0]}!`,
    body: `You're all set for ${title}. ${tickets ? "Show this email at the door." : `Show this email to ${club} when you get your order.`}`,
    rows: [
      ["Name", oneLine(o.name)],
      ...o.lines.map((l): [string, string] => [`${l.quantity} × ${l.name}`, dollars(l.quantity * l.cents)]),
      ["Paid", dollars(o.totalCents)],
      ...o.facts.map((f): [string, string] => [f.label, f.value]),
    ],
    button: tickets ? "See your tickets" : "See your order",
    url: o.url,
    footer: "Keep this email as your receipt. Questions? Reply and we'll help.",
  };
}

/** Our mail service forgets a repeat after 24 hours. Past that, stay quiet instead of risking a second copy. */
export const stillTimeToEmail = (paidAt: Date, now = Date.now()) => now - paidAt.getTime() < 23 * 3_600_000;
/** An address or message it will never accept, or one it already has. Trying again won't help. */
export const wontEverSend = (status: number | null | undefined) => status === 400 || status === 409 || status === 422;
