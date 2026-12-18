import { ReviewPage } from "@omelora/sunrise";
import { AdminHeader } from "@/components/dashboard/AdminHeader";
import { requireFundraiseAdmin } from "@/lib/fundraise/admin";
import { getDonations, pickProject } from "@/lib/fundraise/admin-data";
import { longDate } from "@/lib/fundraise/project-data";
import { DonationsTable } from "./DonationsTable";

export default async function DonationsPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  await requireFundraiseAdmin();
  const { projects, project } = await pickProject(searchParams);
  const donations = await getDonations(project.id);

  return (
    <ReviewPage>
      <AdminHeader title="Donations" projects={projects} projectId={project.id} />
      <DonationsTable key={project.id} donations={donations.map(d => ({ ...d, date: longDate(d.date, "short") }))} />
    </ReviewPage>
  );
}
