import { ReviewPage } from "@omelora/sunrise";
import { AdminHeader } from "@/components/dashboard/AdminHeader";
import { requireFundraiseAdmin } from "@/lib/fundraise/admin";
import { getTeams, pickProject } from "@/lib/fundraise/admin-data";
import { resultsUrl } from "@/lib/fundraise/club-links";
import { longDate, money, today } from "@/lib/fundraise/project-data";
import { TeamsTable } from "./TeamsTable";

export default async function TeamsPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  await requireFundraiseAdmin();
  const { projects, project } = await pickProject(searchParams);
  const teams = await getTeams(project.id);
  const now = today();

  return (
    <ReviewPage>
      <AdminHeader title="Teams" projects={projects} projectId={project.id} />
      <TeamsTable key={project.id} query={project.current ? "" : "?project=" + project.id} teams={teams.map(t => ({
        id: t.id, name: t.name, captains: t.captains.join(", "), raised: t.raised,
        booked: longDate(t.kickoffBooked, "short"),
        kickoff: longDate(t.kickoffDone, "short"),
        funds: longDate(t.fundsSubmitted, "short"),
        status: t.requests.cancelled ? "Cancelled" : t.requests.cancel ? "Wants to cancel" : t.requests.help ? "Needs help" : "",
        note: t.fundsSubmitted || t.requests.cancelled ? "" : t.results ? `They have ${money(t.results.net)} to send`
          : t.eventDate && t.eventDate < now ? "Waiting to hear how it went" : "",
        resultsLink: !project.current && !t.results && !t.fundsSubmitted && !t.requests.cancelled ? resultsUrl(t.id) : "",
      }))} />
    </ReviewPage>
  );
}
