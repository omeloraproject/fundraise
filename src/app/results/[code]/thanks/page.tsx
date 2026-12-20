import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { buttonClasses, textLink } from "@omelora/sunrise";
import { Finished } from "@/components/signup/Finished";
import { CopyLink } from "@/app/portal/invite/copy-link";
import { clubFromResultsLink } from "@/lib/fundraise/results-link";
import { resultsPath } from "@/lib/fundraise/club-links";
import { money } from "@/lib/fundraise/project-data";
import { SUPPORT_EMAIL } from "@/lib/fundraise/links";
import { remittanceState } from "@/lib/fundraise/remittance-state";

export const metadata: Metadata = {
  title: "Thank you for fundraising!",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ResultsThanksPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  // Read the saved results and payment destination, not a client-supplied amount or URL.
  const club = await clubFromResultsLink(code, { fresh: true });
  if (!club) notFound();
  const formPath = resultsPath(club.participationId);
  if (!club.results) redirect(formPath);
  const { collected, spent, net } = club.results;
  const paymentUrl = club.holidayPaymentUrl || club.paymentUrl;
  const state = remittanceState({
    net,
    submitted: club.submitted,
    cancelled: club.cancelled,
    paymentUrl
  });

  return (
    <Finished title="Thank you for fundraising!" text={`We saved ${club.name}'s fundraiser results. Thank you for supporting ${club.project || "Omelora"}!`}>
      <dl className="space-y-3 rounded-xl border border-border bg-muted/40 p-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">Total collected</dt><dd className="font-medium tabular-nums">{money(collected)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">Expenses</dt><dd className="font-medium tabular-nums">{money(spent)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
          <dt className="font-medium">Net proceeds</dt><dd className="text-xl font-semibold tabular-nums">{money(net)}</dd>
        </div>
      </dl>
      {!club.locked && club.holidayPaymentUrl && club.results.paymentReported ? (
        <p className="text-center text-sm text-muted-foreground">
          You reported sending your proceeds. We&apos;ll verify your payment. Thank you!
        </p>
      ) : state === "ready" ? (
        <>
          <p className="text-sm leading-relaxed text-muted-foreground">Send your proceeds through Givebutter. If you&apos;ve already sent them, please don&apos;t pay again. Return to your results to confirm payment.</p>
          <a href={paymentUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses({ size: "lg", className: "w-full" })}>Send funds</a>
          <CopyLink url={paymentUrl} label="Payment link" />
        </>
      ) : state === "unavailable" ? (
        <p className="text-sm leading-relaxed text-muted-foreground">Your results are saved. We haven&apos;t set up your club&apos;s payment link yet. Email <a href={"mailto:" + SUPPORT_EMAIL} className={textLink}>{SUPPORT_EMAIL}</a> for help sending your proceeds.</p>
      ) : state === "submitted" ? (
        <p className="text-center text-sm text-muted-foreground">We&apos;ve received your proceeds. Thank you!</p>
      ) : state === "cancelled" ? (
        <p className="text-center text-sm text-muted-foreground">This fundraiser is closed. No payment is requested here.</p>
      ) : (
        <p className="text-center text-sm text-muted-foreground">There are no additional proceeds to send.</p>
      )}
      {!club.locked ? (
        <Link href={formPath} prefetch={false} className={buttonClasses({ size: "lg", variant: "outline", className: "w-full" })}>{club.holidayPaymentUrl && !club.results.paymentReported && net > 0 ? "Edit results / confirm payment" : "Edit results"}</Link>
      ) : null}
    </Finished>
  );
}
