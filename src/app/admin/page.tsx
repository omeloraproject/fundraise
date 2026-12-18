import Link from "next/link";
import { ChevronDown, ExternalLink } from "lucide-react";
import { ReviewPage, SectionLabel, StatCard, buttonClasses } from "@omelora/sunrise";
import { AdminHeader } from "@/components/dashboard/AdminHeader";
import { ClubRequests } from "@/components/dashboard/ClubRequests";
import { requireFundraiseAdmin } from "@/lib/fundraise/admin";
import { getOverview, getWaitingClubs } from "@/lib/fundraise/admin-data";
import { clubRequests } from "@/lib/fundraise/club-requests";
import { longDate, money } from "@/lib/fundraise/project-data";

type Summary = Awaited<ReturnType<typeof getOverview>>[number];

function ProjectCard({ project: p }: { project: Summary }) {
  const details = [
    p.start && p.end ? `${longDate(p.start)} to ${longDate(p.end)}` : "",
    p.goal || p.clubTarget ? "Goal: " + [p.clubTarget ? `${p.clubTarget} registered clubs` : "", p.goal ? money(p.goal) : ""].filter(Boolean).join(" and ") : "",
  ].filter(Boolean).join(" · ");
  const query = p.current ? "" : "?project=" + p.id;
  const stats: [string, string | number, string][] = [
    ["Targeted clubs", p.targeted, "recruitments"],
    ["Registered clubs", p.registered, "teams"],
    ["Kickoff meetings completed", p.kickoffs, "teams"],
    ["Funds submitted", p.fundsSubmitted, "teams"],
    ["Verified funds", money(p.verified), "donations"],
  ];

  return (
    <details open={p.current} className="group rounded-xl border border-border bg-background">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl p-5 hover:bg-muted group-open:rounded-b-none sm:px-6 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-foreground">{p.name}</h2>
          {details ? <p className="mt-0.5 text-sm text-muted-foreground">{details}</p> : null}
        </div>
        <ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid grid-cols-2 gap-3 px-5 pb-5 sm:px-6 sm:pb-6 lg:grid-cols-5">
        {stats.map(([label, value, page]) => (
          <Link key={label} href={`/admin/${page}${query}`} className="grid rounded-xl transition-opacity last:col-span-2 hover:opacity-70 lg:last:col-span-1">
            <StatCard label={label} value={value} />
          </Link>
        ))}
      </div>
    </details>
  );
}

export default async function Overview() {
  await requireFundraiseAdmin();
  const [projects, waiting] = await Promise.all([getOverview(), getWaitingClubs()]);
  const requests = waiting.flatMap(clubRequests).filter(r => r.kind !== "cancelled");
  const others = projects.filter(p => !p.current);

  return (
    <ReviewPage>
      <AdminHeader title="Overview">
        <a
          className={buttonClasses({ variant: "outline", size: "sm" })}
          href={`https://airtable.com/${process.env.AIRTABLE_BASE_ID}/tbl8zopFSkXIzDKpQ`}
          target="_blank"
          rel="noopener noreferrer"
        >
          New project <ExternalLink className="h-4 w-4" />
        </a>
      </AdminHeader>
      <ClubRequests linked requests={requests} />
      {projects.filter(p => p.current).map(p => <ProjectCard key={p.id} project={p} />)}
      {others.length ? <SectionLabel className="mt-4 px-1">Other projects</SectionLabel> : null}
      {others.map(p => <ProjectCard key={p.id} project={p} />)}
    </ReviewPage>
  );
}
