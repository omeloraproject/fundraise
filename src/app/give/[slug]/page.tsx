import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { describeFundraiser, FundraiserButton, FundraiserPage, type FundraiserPageProps } from "@omelora/sunrise";
import { BRAND } from "@omelora/sunrise/brand";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { GiveForm } from "@/components/give/GiveForm";
import { OrderForm } from "@/components/give/OrderForm";
import { ScanToPay } from "@/components/give/ScanToPay";
import { ShareButton } from "@/components/give/ShareButton";
import { getClubFundraiser } from "@/lib/club-fundraiser";
import { buttonFor, usesStripe } from "@/lib/fundraise/checkout";
import { clubPageUrl } from "@/lib/fundraise/club-links";
import { getClubPage } from "@/lib/fundraise/club-pages";
import { longDate, money } from "@/lib/fundraise/project-data";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ order?: string }> };
const TROUBLE: Record<string, string> = { short: "Someone else is buying the last ones right now. Pick fewer, or try again in half an hour.", failed: "We couldn't open the checkout just now. You weren't charged. Try again in a minute." };
const STRIPE_PAYING = "You'll pay by card on Stripe, and we'll show your order right after. You don't need an account.";
const projectUrl = (key: string) => `${process.env.SITE_URL || BRAND.siteUrl}/projects/${encodeURIComponent(key)}`;

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { slug } = await params;
  const f = await getClubFundraiser(slug), club = f ? null : await getClubPage(slug);
  if (!f && !club) return { title: BRAND.name };
  const url = clubPageUrl(slug), title = f ? `${f.title} by ${f.teamName}` : club!.name;
  const description = f ? f.description.slice(0, 200) : club!.project.summary;
  const image = f?.cover ? `/give/${slug}/cover` : `/api/project-photo/${f?.project.id ?? club!.project.id}`;
  return { title: `${title} | ${BRAND.name}`, description, openGraph: { title, description, url, images: [new URL(image, url)] }, twitter: { card: "summary_large_image" } };
}

export default async function GivePage({ params, searchParams }: Props) {
  const [{ slug }, { order }] = await Promise.all([params, searchParams]);
  const f = await getClubFundraiser(slug);
  if (f) {
    const cover = { src: f.cover ? `/give/${slug}/cover?v=${f.cover.updatedAt.getTime()}` : `/api/project-photo/${f.project.id}`, alt: f.cover ? `${f.teamName}'s photo` : "" };
    const stripe = usesStripe(f.kind), page = describeFundraiser({ ...f, contactEmail: BRAND.email });
    if (stripe) page.footnotes = page.footnotes.map((n) => n.title === "Paying" ? { ...n, text: STRIPE_PAYING } : n);
    return <Shell {...page} cover={cover} project={{ name: f.project.name, summary: f.project.summary, href: projectUrl(f.project.slug || f.project.id) }} action={
      f.state === "cancelled" ? <Closed title="This fundraiser was cancelled." text={f.collectedCents ? "Everyone who paid will get a refund." : "Nobody was charged."} />
      : f.state === "paused" ? <Paused text={f.collectedCents ? "You can't pay right now. If you already paid and this gets cancelled, we'll refund you." : "You can't pay right now."} />
      : f.state === "over" ? <Closed title={f.kind === "product" ? "Orders are closed." : "This fundraiser is over."} text="Thank you to everyone who helped." />
      : f.state === "sold-out" ? <Closed title="Sold out." text={f.contactEmail ? "Ask the club if more will open up." : "Thank you to everyone who helped."} />
      : stripe ? <OrderForm path={`/give/${slug}/pay`} url={`${clubPageUrl(slug)}/pay`} kind={f.kind} button={buttonFor(f)} trouble={order ? TROUBLE[order] : undefined} items={f.items.map((i) => ({ id: i.id, name: i.name, priceCents: i.priceCents, left: i.quantity === null ? null : Math.max(0, i.quantity - i.sold) }))}><ShareButton url={clubPageUrl(slug)} /></OrderForm>
      : !f.givebutterCode || !f.givebutterPath ? <Closed title="Opening soon." text="Check back in a bit." />
      : <div className="flex flex-col gap-3">{f.kind === "donation" ? <GiveForm code={f.givebutterCode} /> : <><FundraiserButton href={`/give/${slug}/pay`}>{buttonFor(f)}</FundraiserButton><p className="text-center text-base text-muted-foreground">You&apos;ll pay on Givebutter, our secure checkout.</p></>}<ShareButton url={clubPageUrl(slug)} /><ScanToPay url={`${clubPageUrl(slug)}/pay`} kind={f.kind} /></div>
    } />;
  }

  // Phase 1 pages. Same addresses, forms and totals as before.
  const club = await getClubPage(slug);
  if (!club) notFound();
  const props: Omit<FundraiserPageProps, "action"> = {
    title: club.name, club: "Club fundraiser", description: club.idea || `We're raising money for ${club.project.name}.`, cover: { src: `/api/project-photo/${club.project.id}`, alt: "" },
    raised: money(club.raised), goal: club.goal ? money(club.goal) : "", percent: club.goal ? (club.raised / club.goal) * 100 : 0, supporters: club.gifts.length ? `${club.gifts.length} ${club.gifts.length === 1 ? "gift" : "gifts"}` : undefined,
    facts: club.eventDate && !club.cancelled ? [{ label: "When", value: longDate(club.eventDate) }] : [], items: [], project: { name: club.project.name, summary: club.project.summary || club.project.name, href: projectUrl(club.project.id) },
    footnotes: club.gifts.length ? [{ title: "Recent gifts", text: <ul className="sr-rows">{club.gifts.slice(0, 10).map((g) => <li key={g.id} className="sr-row"><span className="sr-row-main sr-row-title">{g.name}</span><span className="sr-row-side">{money(g.amount)}</span></li>)}</ul> }] : [],
  };
  return <Shell {...props} action={club.cancelled ? <Closed title="This fundraiser was cancelled." text="It isn't taking gifts anymore." /> : club.paused ? <Paused text="You can't pay right now." /> : <div className="flex flex-col gap-3">{club.code ? <GiveForm code={club.code} /> : <Closed title="Opening soon." text="Check back in a bit." />}<ShareButton url={clubPageUrl(club.slug)} /></div>} />;
}

function Shell(props: FundraiserPageProps) {
  return <div className="min-h-screen bg-background text-foreground"><SiteHeader /><main><FundraiserPage {...props} /></main><SiteFooter /></div>;
}
function Paused({ text }: { text: string }) {
  return <Closed title="This fundraiser is paused." text={<>{text} Questions? Write to <a className="font-medium text-link underline underline-offset-4" href={`mailto:${BRAND.email}`}>{BRAND.email}</a>.</>} />;
}
function Closed({ title, text }: { title: string; text: ReactNode }) {
  return <div className="rounded-2xl bg-muted p-5"><p className="text-lg font-semibold">{title}</p><p className="mt-1 text-base text-muted-foreground">{text}</p></div>;
}
