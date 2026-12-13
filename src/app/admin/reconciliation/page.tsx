import { requireFundraiseAdmin } from "@/lib/phase2/admin";
import { projectRecords, str, links } from "@/lib/phase2/project-data";
import { listAllRecords } from "@/lib/airtable";
import { ManagementTable } from "@/components/dashboard/ManagementTable";
export default async function ReconciliationPage() {
 await requireFundraiseAdmin();
 const [applications,captains,terms] = await Promise.all([projectRecords("Recruitments"),listAllRecords<Record<string,unknown>>("Captains"),listAllRecords<Record<string,unknown>>("Captains History")]);
 const now = new Date().toISOString().slice(0,10);
 const rows = applications.filter(a=>str(a.fields.Key).startsWith("application:")).flatMap(a=>{
  const email=str(a.fields["Applicant Email"]).trim().toLowerCase();
  const identities=captains.filter(c=>str(c.fields.Email).trim().toLowerCase()===email);
  const active=terms.some(t=>links(t.fields.Team).some(id=>links(a.fields.Team).includes(id)) && links(t.fields.Captain).some(id=>identities.some(c=>c.id===id)) && str(t.fields["Access Status"]).toLowerCase()==="approved" && !!str(t.fields["Start Date"]) && str(t.fields["Start Date"])<=now && (!str(t.fields["End Date"]) || str(t.fields["End Date"])>now));
  const status=str(a.fields["Recruitment Status"]);
  const issue=identities.length>1?"Duplicate identity":status==="Approved"&&!active?"Approved without active access":"";
  return issue?[{id:a.id,cells:[str(a.fields["Club Name"]),email,status,issue]}]:[];
 });
 return <ManagementTable title="Reconciliation" headers={["Club","Applicant","Status","Issue"]} rows={rows}/>;
}
