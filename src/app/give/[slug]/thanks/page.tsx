import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { describeFundraiser, textLink } from "@omelora/sunrise";
import { BRAND } from "@omelora/sunrise/brand";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getClubFundraiser } from "@/lib/club-fundraiser";
import { saveOrder } from "@/lib/club-orders";
import { usesStripe } from "@/lib/fundraise/checkout";
import { money } from "@/lib/fundraise/project-data";

export const metadata: Metadata = { title: `Your order | ${BRAND.name}`, robots: { index: false }, referrer: "no-referrer" };

/** Stripe sends people here after they pay. It also saves the order, in case Stripe's own message is slow. */
export default async function ThanksPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ order?: string }> }) {
  const [{ slug }, { order: id }] = await Promise.all([params, searchParams]), f = await getClubFundraiser(slug);
  if (!f || !id || !usesStripe(f.kind)) notFound();
  const order = await saveOrder(id).catch((error) => { console.error("[thanks]", id, error instanceof Error ? error.message : error); return null; });
  if (order && order.fundraiser.id !== f.id) notFound();
  // They already ordered, so the last day to order doesn't matter to them.
  const { facts } = describeFundraiser({ ...f, orderDeadline: null, contactEmail: BRAND.email });
  return (
    <div className="min-h-screen bg-background text-foreground"><SiteHeader /><main className="sr-content-container flex max-w-2xl flex-col gap-8 py-12">
      {order ? <>
        <header><h1 className="text-3xl font-semibold tracking-tight">Thank you, {order.name.split(" ")[0]}!</h1><p className="mt-2 text-lg text-muted-foreground">You&apos;re all set for {f.title}. Take a screenshot of this page to show {f.teamName}.</p></header>
        <section className="rounded-2xl bg-muted p-5"><p className="text-lg font-semibold">{order.name}</p>
          <ul className="mt-3 flex flex-col gap-2 text-base">{order.lines.map((l) => <li key={l.itemId} className="flex justify-between gap-4"><span>{l.quantity} × {l.name}</span><span>{money(l.quantity * l.cents / 100)}</span></li>)}</ul>
          <p className="mt-3 flex justify-between border-t border-border pt-3 text-base font-semibold"><span>Paid</span><span>{money(order.totalCents / 100)}</span></p></section>
        {facts.length ? <dl className="flex flex-col gap-4">{facts.map((x) => <div key={x.label}><dt className="text-base text-muted-foreground">{x.label}</dt><dd className="text-lg">{x.value}</dd></div>)}</dl> : null}
      </> : <header><h1 className="text-3xl font-semibold tracking-tight">We&apos;re checking your payment</h1><p className="mt-2 text-lg text-muted-foreground">Refresh this page in a minute. If you paid and it still says this, write to <a className={textLink} href={`mailto:${BRAND.email}`}>{BRAND.email}</a>. Don&apos;t pay again.</p></header>}
      <p><Link className={textLink} href={`/give/${slug}`}>Back to the fundraiser</Link></p>
    </main><SiteFooter /></div>
  );
}
