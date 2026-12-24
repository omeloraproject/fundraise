import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses, EmptyState, PhotoCard, PublicPageHeader } from "@omelora/sunrise";
import { BRAND } from "@omelora/sunrise/brand";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { money } from "@/lib/fundraise/project-data";
import { publicFundraisers, type PublicFundraiser } from "@/lib/public-fundraisers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Club fundraisers | ${BRAND.name}`,
  description: "See what student clubs are raising money for. Buy a ticket, order something or give.",
};

function List({ title, items }: { title: string; items: PublicFundraiser[] }) {
  if (!items.length) return null;
  return (
    <section>
      <h2 className="sr-headline !text-2xl">{title}</h2>
      <ul className="mt-5 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((f) => (
          <PhotoCard key={f.slug} as="li" link={Link} href={`/give/${f.slug}`} title={f.title} imageUrl={f.image}
            metadata={f.title === f.club ? undefined : f.club} text={`Project: ${f.project}`}>
            {f.raisedCents > 0 ? <span><strong className="font-semibold text-foreground">{money(f.raisedCents / 100)}</strong> raised{f.goalCents > 0 ? ` of ${money(f.goalCents / 100)}` : ""}</span> : f.open ? "Just getting started" : null}
          </PhotoCard>
        ))}
      </ul>
    </section>
  );
}

export default async function Home() {
  const all = await publicFundraisers().catch((error) => (console.error("[home] fundraisers", error), null));
  const start = <a className={buttonClasses({ variant: "outline" })} href={`${process.env.SITE_URL || BRAND.siteUrl}/clubs`}>Fundraise<span className="hidden sm:inline">&nbsp;with your club</span></a>;
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader action={start} />
      <main className="flex-1">
        <PublicPageHeader title="Club fundraisers" description="Student clubs raise money so more young people can learn. Pick one to buy a ticket, order something or give." />
        <div className="sr-content-container flex flex-col gap-12 pb-16 pt-4">
          {all?.length ? <><List title="Happening now" items={all.filter((f) => f.open)} /><List title="Finished" items={all.filter((f) => !f.open)} /></>
            : <EmptyState description={all ? "No clubs are raising money right now. Check back soon." : "We can't load the fundraisers right now. Please try again soon."} />}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
