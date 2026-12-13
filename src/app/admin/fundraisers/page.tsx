import { requireFundraiseAdmin } from "@/lib/phase2/admin";
import { projectRecords, str, links, money } from "@/lib/phase2/project-data";
import { listAllRecords } from "@/lib/airtable";
import { ManagementTable } from "@/components/dashboard/ManagementTable";

export default async function FundraisersPage() {
  await requireFundraiseAdmin();
  const [fundraisers, teams] = await Promise.all([
    projectRecords("Team Fundraisers", "Linked Project"),
    listAllRecords<Record<string, unknown>>("Teams")
  ]);
  const names = new Map(teams.map(t => [t.id, str(t.fields["Team Name"])]));
  return <ManagementTable title="Fundraisers"
    headers={["Fundraiser", "Team", "Goal", "Date", "Status"]}
    rows={fundraisers.map(r => ({
      id: r.id,
      cells: [
        str(r.fields.Name),
        names.get(links(r.fields["Linked Team"])[0]) || "Unassigned",
        money(Number(r.fields["Fundraising Goal"]) || 0),
        str(r.fields["Fundraiser Date"]) || str(r.fields["Preferred Date"]),
        str(r.fields["Fundraiser Status"]) || str(r.fields.Status)
      ]
    }))} />;
}
