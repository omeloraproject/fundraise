import Link from "next/link";
import { ChevronDown, HandHeart, RefreshCw, ExternalLink } from "lucide-react";
import { FundraiserTimeline } from "@/app/portal/fundraiser-timeline";
import {
  DashboardPage,
  buttonClasses,
  DashboardHeader,
  SectionTitle,
  SummaryLines,
  SectionCard,
} from "@omelora/sunrise";
import {
  GROUP_CHAT_URL,
  OFFICE_HOURS_URL,
  SUPPORT_EMAIL,
} from "@/lib/fundraise/links";
import type { ClubProgress } from "@/lib/fundraise/next-step";
import { portalData } from "@/lib/fundraise/portal-data";
import { ownApplications } from "@/lib/fundraise/own-applications";
import { requestsFor } from "@/lib/fundraise/requests";
import {
  httpsUrl, links, longDate, money, str, today,
} from "@/lib/fundraise/project-data";
import { read } from "@/lib/fundraise/tables";
import { realIdea } from "@/lib/fundraise/idea";

const methods: Record<string, string> = {
  donation: "Donation drive",
  "ticketed-event": "Ticketed event",
  "product-sale": "Product sale",
  offline: "Offline fundraiser",
  hybrid: "Hybrid fundraiser",
};

export default async function ClubHome({
  hasTeams = true,
  name,
}: {
  hasTeams?: boolean;
  name?: string | null;
}) {
  const [teams, project, applications] = await Promise.all([
    hasTeams ? portalData() : Promise.resolve([]),
    read.currentProject(),
    ownApplications(),
  ]);

  const now = today();
  const projectEnd = str(project?.fields["Campaign End"]);
  const projectStart = str(project?.fields["Campaign Start"]);
  const projectName =
    str(project?.fields["Project Name"]) || "Your fundraiser";

  const projectSlug = str(project?.fields["Slug"]);
  const projectOrigin = process.env.NODE_ENV === "development"
    ? "http://localhost:3000"
    : "https://www.omelora.org";

  const projectUrl = projectSlug
    ? `${projectOrigin}/projects/${encodeURIComponent(projectSlug)}`
    : null;

  const daysLeft = projectEnd
    ? Math.max(0, Math.round(
        (Date.parse(projectEnd) - Date.parse(now)) / 86400000
      ))
    : null;

  const approved = teams
    .filter(t => t.participation.length === 1)
    .map(t => ({
      id: t.participation[0].id,
      name: t.name,
      fields: t.participation[0].fields,
      pending: false,
      editable: t.editable,
      page: t.page,
      requests: t.requests,
      verified: t.verified,
      results: t.results,
    }));

  const pending = applications
    .filter(a => !teams.some(t =>
      t.participation.length === 1 &&
      links(a.fields.Team).includes(t.id)
    ))
    .map(a => ({
      id: a.id,
      name: str(a.fields["Club Name"]),
      fields: a.fields,
      pending: true,
      editable: false,
      page: null,
      requests: requestsFor({}),
      verified: 0,
      results: null,
    }));

  const entries = [...approved, ...pending];

  return (
    <DashboardPage width="md">
      <DashboardHeader
        title={name?.trim()
          ? `Hello, ${name.trim().split(/\s+/)[0]}!`
          : "Welcome!"}
        description={
          [...new Set([
            ...teams.map(t => t.name),
            ...entries.map(t => t.name),
          ].filter(Boolean))].join(" · ") || "Club Portal"
        }
        actions={
          <Link
            href="/dashboard"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-input bg-gradient-to-b from-white to-muted px-3 text-sm font-medium shadow-sm"
          >
            Refresh
            <RefreshCw className="h-4 w-4" />
          </Link>
        }
      />


      {!entries.length && (
        <SectionCard>
          <h2 className="font-semibold">{projectName}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Your club has not registered for this project yet.
          </p>
          <Link href="/register"
            className="mt-4 inline-block text-link underline">
            Explore fundraising projects
          </Link>
        </SectionCard>
      )}

      {entries.map(t => {
        const p = t.fields;
        const goal = Number(p["Goal Cents"] || 0) / 100;
        const idea = realIdea(str(p["Fundraiser Idea"])) || "";
        const eventDate = str(p["Event Date"]);
        const method = str(p["Fundraiser Type"]);

        const progress: ClubProgress = {
          kickoffBooked: !!p["Meeting Scheduled"],
          kickoffDone: !!p["Meeting Completed"],
          eventDate,
          hasIdea: !!idea,
          hasPage: !!t.page?.code,
          raised: t.verified,
          resultsSent: !!t.results,
          toSend: t.results?.net ?? 0,
          fundsSubmitted: !!p["Funds Submitted"],
          cancelled: !!t.requests.cancelled,
          today: now,
          projectEnd,
        };

        const completed = !t.pending &&
          !progress.cancelled &&
          (progress.fundsSubmitted ||
            (progress.resultsSent && progress.toSend <= 0));

        return (
          <SectionCard key={t.id}>
            <details
              open={!completed && !progress.cancelled}
              className="group"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-link text-primary-foreground">
                    <HandHeart className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <SectionTitle>{projectName}</SectionTitle>
                    {entries.length > 1 && (
                      <p className="text-sm text-muted-foreground">
                        {t.name}
                      </p>
                    )}
                    {(completed || progress.cancelled) && (
                      <p className="text-sm text-muted-foreground">
                        {progress.cancelled ? "Cancelled" : "Completed"}
                      </p>
                    )}
                  </div>
                </div>
                <ChevronDown
                  aria-hidden
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                />
              </summary>

              <div className="mt-4">
                <SummaryLines>
                  <p>
                    <strong>{money(t.verified)}</strong>
                    {goal > 0
                      ? <> raised of <strong>{money(goal)}</strong></>
                      : " raised"}
                  </p>

                  {!completed && !progress.cancelled && (
                    <p>
                      {projectStart && now < projectStart
                        ? <>Starts <strong>{longDate(projectStart, "short")}</strong></>
                        : daysLeft !== null
                          ? <><strong>{daysLeft}</strong> days remaining</>
                          : null}
                    </p>
                  )}

                  {eventDate && (
                    <p>
                      Fundraiser scheduled for{" "}
                      <strong>{longDate(eventDate, "short")}</strong>
                    </p>
                  )}
                </SummaryLines>

                {projectUrl && (
                  <div className="mt-4">
                    <a
                      href={projectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonClasses({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      View project
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-border pt-5">
                <FundraiserTimeline
                  id={t.id}
                  club=""
                  embedded
                  editable={t.editable}
                  pending={t.pending}
                  page={t.page}
                  bookingUrl={httpsUrl(project?.fields["Booking URL"])}
                  groupChatUrl={
                    httpsUrl(project?.fields["Group Chat URL"]) ||
                    httpsUrl(GROUP_CHAT_URL)
                  }
                  officeHoursUrl={OFFICE_HOURS_URL}
                  resourcesUrl={httpsUrl(project?.fields["Resources URL"]) || undefined}
                  fundraiserType={methods[method] || method}
                  fundraiserGoal={goal ? money(goal) : "Not set"}
                  plan={{
                    method,
                    goal,
                    date: eventDate,
                    min: projectStart,
                    max: projectEnd,
                  }}
                  requests={t.requests}
                  progress={progress}
                  registeredDate={longDate(
                    str(p["Registered Date"] || p["Submitted Date"]),
                    "short"
                  )}
                  meetingDate={longDate(
                    str(p["Meeting Completed"]), "short"
                  )}
                  eventDate={longDate(eventDate, "short")}
                  deadline={longDate(projectEnd, "short")}
                  idea={idea}
                />
              </div>

              <p className="border-t border-border pt-4 text-xs text-muted-foreground">
                Need help?{" "}
                <a className="underline"
                  href={"mailto:" + SUPPORT_EMAIL}>
                  Contact our team
                </a>
              </p>
            </details>
          </SectionCard>
        );
      })}
    </DashboardPage>
  );
}
