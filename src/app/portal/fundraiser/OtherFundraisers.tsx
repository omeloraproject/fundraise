import { ChevronDown } from "lucide-react";
import { DetailField, SectionLabel, buttonClasses } from "@omelora/sunrise";
import { clubPagePath, resultsPath } from "@/lib/fundraise/club-links";
import { methodLabel } from "@/lib/fundraise/methods";
import { otherFundraisers, type OtherFundraiser } from "@/lib/fundraise/other-fundraisers";
import { longDate, money, today } from "@/lib/fundraise/project-data";

/** A card for each other project this club fundraised for. Open one to see the details. */
export async function OtherFundraisers({ teamId, club, editable }: {
  teamId: string;
  /** They can tell us how each one went. */
  editable: boolean;
  /** The club's name, for someone who has more than one. */
  club: string;
}) {
  const fundraisers = await otherFundraisers(teamId);
  if (!fundraisers.length) return null;
  const now = today();
  const upcoming = fundraisers.some(f => !f.cancelled && f.date >= now);
  const label = upcoming ? "Your other fundraisers" : "Your previous fundraisers";
  return (
    <section className="flex flex-col gap-3">
      <SectionLabel className="mt-2 px-1">{club ? `${club}: ${label.toLowerCase()}` : label}</SectionLabel>
      {fundraisers.map(f => <Card key={f.id} fundraiser={f} now={now} editable={editable} />)}
    </section>
  );
}

function Card({ fundraiser: f, now, editable }: { fundraiser: OtherFundraiser; now: string; editable: boolean }) {
  const when = f.cancelled ? "Cancelled" : f.date ? (f.date >= now ? "Coming up " : "") + longDate(f.date) : "";
  return (
    <details className="group rounded-xl border border-border bg-background">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl p-5 hover:bg-muted sm:px-6 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">{f.project}</h2>
          <p className="mt-0.5 break-words text-sm text-muted-foreground">
            {[f.idea, when, f.raised ? `${money(f.raised)} raised` : ""].filter(Boolean).join(" · ") || "No details saved"}
          </p>
        </div>
        <ChevronDown aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid gap-5 px-5 pb-5 pt-1 sm:grid-cols-2 sm:px-6 sm:pb-6">
        <DetailField label="Raised on your page" value={money(f.raised)} />
        <DetailField label="Goal" value={f.goal ? money(f.goal) : "Not set"} />
        <DetailField label="Event date" value={longDate(f.date) || "Not set"} />
        <DetailField label="How you raised money" value={f.method ? methodLabel(f.method) : "Not set"} />
        {f.results ? <>
          <DetailField label="Collected yourselves" value={`${money(f.results.collected)}, minus ${money(f.results.spent)} spent`} />
          <DetailField label="People who came" value={String(f.results.people)} />
          {f.results.change ? <div className="sm:col-span-2"><DetailField label="What you'd do differently"><p className="whitespace-pre-wrap break-words text-sm text-foreground">{f.results.change}</p></DetailField></div> : null}
        </> : null}
        {f.fundsSubmitted ? <DetailField label="Funds sent in" value={longDate(f.fundsSubmitted)} /> : null}
        {editable && !f.cancelled && !f.fundsSubmitted ? (
          <div className="sm:col-span-2"><a className={buttonClasses({ variant: f.results ? "outline" : "primary", size: "sm" })} href={resultsPath(f.id)}>{f.results ? "Change your answers" : "Tell us how it went"}</a></div>
        ) : null}
        {f.page ? <div className="sm:col-span-2"><a className={buttonClasses({ variant: "outline", size: "sm" })} href={clubPagePath(f.page)} target="_blank" rel="noopener noreferrer">View that page</a></div> : null}
      </div>
    </details>
  );
}
