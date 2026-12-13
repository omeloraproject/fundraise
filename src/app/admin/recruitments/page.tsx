import { requireFundraiseAdmin } from "@/lib/phase2/admin";
import { projectRecords, str, links } from "@/lib/phase2/project-data";
import { listAllRecords } from "@/lib/airtable";
import { RecruitmentTable } from "./RecruitmentTable";

export default async function RecruitmentPage() {
  await requireFundraiseAdmin();
  const [records, teams] = await Promise.all([
    projectRecords("Recruitments"),
    listAllRecords<Record<string, unknown>>("Teams")
  ]);

  const applications = records
    .filter(r => str(r.fields.Key).startsWith("application:"))
    .map(r => ({
      id: r.id,
      club: str(r.fields["Club Name"]),
      location: str(r.fields["Club Location"]),
      applicant: str(r.fields["Applicant Name"]),
      email: str(r.fields["Applicant Email"]),
      status: str(r.fields["Recruitment Status"]),
      submitted: str(r.fields["Submitted Date"]),
      method: str(r.fields["Fundraiser Type"]),
      eventDate: str(r.fields["Event Date"]),
      goal: Number(r.fields["Goal Cents"] || 0) / 100,
      proposal: str(r.fields["Fundraiser Idea"]),
      teamId: links(r.fields.Team)[0] || ""
    }))
    .sort((a, b) => b.submitted.localeCompare(a.submitted));

  const options = teams
    .filter(t => !["Archived", "Rejected"].includes(str(t.fields.Status)))
    .map(t => ({
      id: t.id,
      name: [str(t.fields["Team Name"]), str(t.fields.City), str(t.fields.State)]
        .filter(Boolean).join(", ")
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return <RecruitmentTable applications={applications} teams={options}
    writesEnabled={process.env.FUNDRAISE_ENABLE_APPROVALS === "true"} />;
}
