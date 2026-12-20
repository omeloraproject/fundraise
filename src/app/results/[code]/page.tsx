import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AppNavbar,
  PageDescription,
  SectionCard,
  textLink,
} from "@omelora/sunrise";
import { ResultsForm } from "@/app/portal/results/ResultsForm";
import { clubFromResultsLink } from "@/lib/fundraise/results-link";
import { photoCount } from "@/lib/fundraise/save-results";
import { addPhoto, saveResults } from "./actions";

export const metadata: Metadata = {
  title: "Fundraiser results",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ResultsLinkPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const club = await clubFromResultsLink(code);
  if (!club) notFound();

  return (
    <div className="min-h-screen bg-sunrise-50">
      <AppNavbar appName="Fundraise" />

      <main className="mx-auto max-w-xl px-4 py-8 sm:px-6 sm:py-12">
        <SectionCard>
          <div className="space-y-6">
            <header>
              <h1 className="text-center text-2xl font-bold tracking-tight text-foreground sm:text-[1.65rem]">
                Hi, {club.name}!
              </h1>

              <PageDescription>
                Thank you for fundraising for {club.project || "Omelora"}
                {club.idea ? ` with "${club.idea}"` : ""}.
                This takes about two minutes.
              </PageDescription>
            </header>

            {club.results ? (
              <Link
                href={`/results/${code}/thanks`}
                prefetch={false}
                className={textLink}
              >
                View fundraiser summary and payment options
              </Link>
            ) : null}

            <ResultsForm paymentUrl={club.holidayPaymentUrl}
              byLink
              id={code}
              saved={club.results}
              photosSent={
                club.results
                  ? await photoCount(club.results.fundraiserId)
                  : 0
              }
              locked={club.locked}
              save={saveResults}
              addPhoto={addPhoto}
            />
          </div>
        </SectionCard>
      </main>
    </div>
  );
}
