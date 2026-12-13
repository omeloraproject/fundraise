import { requireFundraiseAdmin } from "@/lib/phase2/admin";
import { projectRecords, str, links } from "@/lib/phase2/project-data";
import { listAllRecords } from "@/lib/airtable";
import { ManagementTable } from "@/components/dashboard/ManagementTable";

export default async function TeamsPage() {
  await requireFundraiseAdmin();
  const [participations, teams] = await Promise.all([
    projectRecords("Teams History"),
    listAllRecords<Record<string, unknown>>("Teams")
  ]);
  const names = new Map(teams.map(t => [t.id, str(t.fields["Team Name"])]));
  return <ManagementTable title="Teams"
    headers={["Team", "Stage", "Kickoff", "Review"]}
    rows={participations.map(p => ({
      id: p.id,
      href: "/admin/teams/" + p.id,
      cells: [
        names.get(links(p.fields.Team)[0]) || "Unknown team",
        str(p.fields.Stage),
        p.fields["Meeting Completed"] ? "Completed" :
          p.fields["Meeting Scheduled"] ? "Scheduled" : "Not scheduled",
        str(p.fields["Review Status"])
      ]
    }))} />;
}
