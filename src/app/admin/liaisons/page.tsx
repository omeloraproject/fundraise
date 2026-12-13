import { requireFundraiseAdmin } from "@/lib/phase2/admin";
import { projectRecords, str, links } from "@/lib/phase2/project-data";
import { listAllRecords } from "@/lib/airtable";
import { ReviewPage, PageHeader, DataTable, DataRow, DataCell } from "@omelora/sunrise";
export default async function Liaisons() {
  await requireFundraiseAdmin();
  const [rows, terms] = await Promise.all([projectRecords("Recruitments"), listAllRecords<Record<string, unknown>>("Liaisons History")]);
  const prospects = rows.filter(r => str(r.fields.Key).startsWith("phase2:"));
  const approved = rows.filter(r => str(r.fields.Key).startsWith("application:") && str(r.fields["Recruitment Status"]) === "Approved");
  return <ReviewPage><PageHeader title="Liaisons" /><DataTable headers={["Division", "Targeted clubs", "Distribution recorded", "Attributed approved clubs"]}>
    {terms.map(t => {
      const targeted = prospects.filter(r => links(r.fields["Liaison Term"]).includes(t.id));
      if (!targeted.length) return null;
      const attributed = new Set(approved.filter(r => links(r.fields["Liaison Term"]).includes(t.id)).flatMap(r => links(r.fields.Team)));
      return <DataRow key={t.id}><DataCell>{str(t.fields.Division) || String(t.fields.Division || "Unknown")}</DataCell><DataCell>{targeted.length}</DataCell><DataCell>{targeted.filter(r => !!r.fields["Distribution Date"]).length}</DataCell><DataCell>{attributed.size}</DataCell></DataRow>;
    })}
  </DataTable></ReviewPage>;
}
