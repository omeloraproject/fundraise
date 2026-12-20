import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionCard, textLink } from "@omelora/sunrise";
import { SiteHeader } from "@/components/SiteHeader";
import { ResultsForm } from "@/app/portal/results/ResultsForm";
import { clubFromResultsLink } from "@/lib/fundraise/results-link";
import { photoCount } from "@/lib/fundraise/save-results";
import { addPhoto, saveResults } from "./actions";

export const metadata: Metadata = { title: "How did it go?", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** "How did it go?" for a club with a private link and no account. */
export default async function ResultsLinkPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const club = await clubFromResultsLink(code);
  if (!club) notFound();

  return (
    <div className="min-h-screen bg-sunrise-50">
      <SiteHeader />
      <main className="mx-auto max-w-xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <div>
          <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground">Hi, {club.name}! How did it go?</h1>
          <p className="mt-3 break-words text-base leading-relaxed text-muted-foreground">
            Thank you for fundraising for {club.project || "Omelora"}{club.idea ? ` with "${club.idea}"` : ""}. This takes about two minutes.
          </p>
        </div>
        {club.results ? <Link href={`/results/${code}/thanks`} prefetch={false} className={textLink}>View fundraiser summary and payment options</Link> : null}
        <SectionCard>
          <ResultsForm byLink id={code} saved={club.results} photosSent={club.results ? await photoCount(club.results.fundraiserId) : 0}
            locked={club.locked} save={saveResults} addPhoto={addPhoto} />
        </SectionCard>
      </main>
    </div>
  );
}
