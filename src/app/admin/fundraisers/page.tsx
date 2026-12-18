import { ReviewPage } from "@omelora/sunrise";
import { AdminHeader } from "@/components/dashboard/AdminHeader";
import { requireFundraiseAdmin } from "@/lib/phase2/admin";
import { getFundraisers, pickProject } from "@/lib/phase2/admin-data";
import { methodLabel } from "@/lib/phase2/methods";
import { longDate } from "@/lib/phase2/project-data";
import { FundraisersTable } from "./FundraisersTable";

export default async function FundraisersPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  await requireFundraiseAdmin();
  const { projects, project } = await pickProject(searchParams);
  const fundraisers = await getFundraisers(project.id);

  return (
    <ReviewPage>
      <AdminHeader title="Fundraisers" projects={projects} projectId={project.id} />
      <FundraisersTable key={project.id} query={project.current ? "" : "?project=" + project.id} fundraisers={fundraisers.map(f => ({
        ...f, date: longDate(f.date, "short"), method: f.method ? methodLabel(f.method) : "",
      }))} />
    </ReviewPage>
  );
}
