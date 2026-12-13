import { requireFundraiseAdmin } from "@/lib/phase2/admin";
import { projectRecords, str, money } from "@/lib/phase2/project-data";
import { ManagementTable } from "@/components/dashboard/ManagementTable";

export default async function DonationsPage() {
  await requireFundraiseAdmin();
  const donations = await projectRecords("Donations", "Linked Project");
  return <ManagementTable title="Donations"
    headers={["Reference", "Amount", "Status"]}
    rows={donations.map(r => ({
      id: r.id,
      cells: [
        str(r.fields["Givebutter Transaction ID"]) || r.id,
        money(Number(r.fields.Value) || 0),
        r.fields["Refunded At"] ? "Refunded" : str(r.fields.Status)
      ]
    }))} />;
}
