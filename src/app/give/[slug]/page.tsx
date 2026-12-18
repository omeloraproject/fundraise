import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { ProgressBar, SectionCard, SectionTitle, textLink } from "@omelora/sunrise";
import { SiteHeader } from "@/components/SiteHeader";
import { GiveForm } from "@/components/give/GiveForm";
import { ShareButton } from "@/components/give/ShareButton";
import { ReadMore } from "@/components/projects/ReadMore";
import { avatarColor } from "@/lib/avatar";
import { donorInitials, formatRelativeTime } from "@/lib/format";
import { clubPageUrl } from "@/lib/fundraise/club-links";
import { getClubPage } from "@/lib/fundraise/club-pages";
import { longDate, money } from "@/lib/fundraise/project-data";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const club = await getClubPage((await params).slug);
  if (!club) return { title: "Omelora Fundraise" };
  const url = clubPageUrl(club.slug);
  return {
    title: `${club.name} | Omelora`,
    description: club.project.summary,
    openGraph: {
      title: `${club.name} is fundraising for ${club.project.name}`,
      description: club.project.summary,
      url,
      images: [new URL(`/api/project-photo/${club.project.id}`, url)],
    },
  };
}

export default async function ClubPage({ params }: Props) {
  const club = await getClubPage((await params).slug);
  if (!club) notFound();

  return (
    <div className="min-h-screen bg-sunrise-50">
      <SiteHeader />

      <main className="mx-auto grid max-w-5xl items-start gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-x-8">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{club.name}</h1>
          <p className="mt-2 text-lg leading-relaxed text-muted-foreground">is fundraising for {club.project.name}</p>
          <div className="mt-5 aspect-[16/10] overflow-hidden rounded-2xl bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/project-photo/${club.project.id}`} alt="" className="h-full w-full object-cover" />
          </div>
        </div>

        <aside className="min-w-0 space-y-4 lg:row-span-2">
          <SectionCard>
            <p className="text-muted-foreground">
              <span className="text-3xl font-semibold tabular-nums text-foreground">{money(club.raised)}</span>
              {club.goal > 0 ? ` raised of ${money(club.goal)}` : " raised"}
            </p>
            {club.goal > 0 ? <div className="mt-3"><ProgressBar value={club.raised} max={club.goal} label={`${money(club.raised)} of ${money(club.goal)} raised`} /></div> : null}
            <p className="mt-3 text-sm text-muted-foreground">
              {club.cancelled && !club.gifts.length ? "No gifts yet" : club.gifts.length ? `${club.gifts.length} ${club.gifts.length === 1 ? "gift" : "gifts"} so far` : "Be the first to give."}
            </p>
            {club.cancelled ? null : <div className="mt-4"><ShareButton url={clubPageUrl(club.slug)} /></div>}
          </SectionCard>
          {club.cancelled ? (
            <SectionCard><p className="text-sm leading-relaxed text-muted-foreground">This club&apos;s fundraiser was cancelled, so it isn&apos;t taking gifts. You can still <a className={textLink} href="https://omelora.org">learn about Omelora</a>.</p></SectionCard>
          ) : club.code ? <GiveForm code={club.code} /> : (
            <SectionCard><p className="text-sm leading-relaxed text-muted-foreground">Donations for this club open soon. Check back in a bit!</p></SectionCard>
          )}
        </aside>

        <div className="min-w-0 space-y-6">
          {club.idea ? (
            <SectionCard>
              <SectionTitle>What we&apos;re doing</SectionTitle>
              <p className="mt-3 whitespace-pre-wrap text-base leading-relaxed text-foreground">{club.idea}</p>
              {club.eventDate && !club.cancelled ? <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays className="h-4 w-4" aria-hidden />{longDate(club.eventDate)}</p> : null}
            </SectionCard>
          ) : null}
          <SectionCard>
            <SectionTitle>Where the money goes</SectionTitle>
            <p className="mt-3 text-base leading-relaxed text-foreground">{club.project.summary || club.project.name}</p>
            {club.project.story ? <div className="mt-3"><ReadMore text={club.project.story} /></div> : null}
          </SectionCard>
          {club.gifts.length ? (
            <SectionCard>
              <SectionTitle>Recent gifts</SectionTitle>
              <ul className="mt-4 space-y-3">
                {club.gifts.slice(0, 10).map(g => (
                  <li key={g.id} className="flex items-center gap-3">
                    <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white ${avatarColor(g.id)}`}>{donorInitials(g.name)}</span>
                    <div>
                      <p className="text-sm font-medium text-foreground">{g.name} gave {money(g.amount)}</p>
                      <p className="text-sm text-muted-foreground">{formatRelativeTime(g.date)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </SectionCard>
          ) : null}
          <p className="text-center text-sm text-muted-foreground">Want to fundraise with your club too? <Link className={textLink} href="/signup">Sign up</Link></p>
        </div>
      </main>
    </div>
  );
}
