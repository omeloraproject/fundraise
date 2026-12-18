import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DetailField, PageHeader, ReviewPage, SectionCard, SectionTitle, buttonClasses } from "@omelora/sunrise";
import { CancelClub } from "@/components/dashboard/CancelClub";
import { ClubPageLink } from "@/components/dashboard/ClubPageLink";
import { ClubRequests } from "@/components/dashboard/ClubRequests";
import { CopyButton } from "@/components/dashboard/CopyButton";
import { MilestoneButton } from "@/components/dashboard/MilestoneButton";
import { requireFundraiseAdmin } from "@/lib/fundraise/admin";
import { getTeam } from "@/lib/fundraise/admin-data";
import { resultsUrl } from "@/lib/fundraise/club-links";
import { clubRequests } from "@/lib/fundraise/club-requests";
import { methodLabel } from "@/lib/fundraise/methods";
import { longDate, money } from "@/lib/fundraise/project-data";
import { EventPhotos } from "./EventPhotos";

export default async function TeamPage({ params }: { params: Promise<{ id: string }> }) {
  await requireFundraiseAdmin();
  const found = await getTeam((await params).id);
  if (!found) notFound();
  const { team: t, project } = found;

  return (
    <ReviewPage width="md">
      <PageHeader title={t.name} actions={
        <Link className={buttonClasses({ variant: "outline", size: "sm", className: "whitespace-nowrap" })} href={"/admin/teams" + (project && !project.current ? "?project=" + project.id : "")}>All teams</Link>
      } />
      <ClubRequests requests={clubRequests(t)} />
      <SectionCard>
        <div className="grid gap-5 sm:grid-cols-2">
          <DetailField label="Project" value={project?.name} />
          <DetailField label="Captains" value={t.captains.join(", ")} />
          <DetailField label="Kickoff call"><MilestoneButton teamId={t.id} milestone="kickoff" label="Mark completed" date={longDate(t.kickoffDone)} /></DetailField>
          <DetailField label="Funds"><MilestoneButton teamId={t.id} milestone="funds" label="Mark submitted" date={longDate(t.fundsSubmitted)} /></DetailField>
          <DetailField label="Goal" value={t.goal ? money(t.goal) : "Not set"} />
          <DetailField label="Verified funds" value={money(t.raised)} />
          <DetailField label="Club says it raised" value={t.reported ? money(t.reported) : "Nothing reported"} />
          <DetailField label="Registered" value={longDate(t.registered) || "No date saved"} />
          <DetailField label="How they'll raise money" value={t.method ? methodLabel(t.method) : "Not set"} />
          <DetailField label="Event date" value={longDate(t.eventDate) || "Not set"} />
          <div className="sm:col-span-2">
            <DetailField label="Club page"><ClubPageLink teamId={t.id} page={t.page} /></DetailField>
          </div>
          {project && !project.current && !t.fundsSubmitted && !t.requests.cancelled ? (
            <div className="sm:col-span-2">
              <DetailField label="How did it go? form">
                <p className="mb-2 text-sm text-muted-foreground">Send this to the club&apos;s captains. They don&apos;t need an account, and anyone with the link can answer for the club.</p>
                <CopyButton text={resultsUrl(t.id)} label="Copy form link" />
              </DetailField>
            </div>
          ) : null}
          <div className="sm:col-span-2">
            <DetailField label="Fundraiser idea"><p className="whitespace-pre-wrap text-sm text-foreground">{t.idea || "—"}</p></DetailField>
          </div>
        </div>
      </SectionCard>
      {t.results ? (
        <SectionCard>
          <SectionTitle>How it went</SectionTitle>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <DetailField label="Collected" value={money(t.results.collected)} />
            <DetailField label="Spent" value={money(t.results.spent)} />
            <DetailField label="To send us" value={money(t.results.net)} />
            <DetailField label="People who came" value={String(t.results.people)} />
            <DetailField label="Told us on" value={longDate(t.results.sentOn)} />
            <div className="sm:col-span-2">
              <DetailField label="What they'd change"><p className="whitespace-pre-wrap text-sm text-foreground">{t.results.change || "Nothing added"}</p></DetailField>
            </div>
            <div className="sm:col-span-2">
              <DetailField label="Photos">
                <Suspense fallback={<p className="text-sm text-muted-foreground">Loading photos…</p>}><EventPhotos fundraiserId={t.results.fundraiserId} /></Suspense>
              </DetailField>
            </div>
          </div>
        </SectionCard>
      ) : null}
      {t.requests.cancelled || t.requests.cancel || t.fundsSubmitted ? null : <CancelClub teamId={t.id} club={t.name} />}
    </ReviewPage>
  );
}
