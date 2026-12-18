import { EmptyState, ReviewPage } from "@omelora/sunrise";
import { AdminHeader } from "@/components/dashboard/AdminHeader";
import { LinksNotice } from "@/components/dashboard/LinksNotice";
import { requireFundraiseAdmin } from "@/lib/fundraise/admin";
import { getLiaisonGroups, pickProject } from "@/lib/fundraise/admin-data";
import { LiaisonList } from "./LiaisonList";

export default async function LiaisonsPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  await requireFundraiseAdmin();
  const { projects, project } = await pickProject(searchParams);
  const groups = await getLiaisonGroups(project.id);

  return (
    <ReviewPage>
      <AdminHeader title="Liaisons" projects={projects} projectId={project.id} />
      <LinksNotice project={project} />
      {groups.length
        ? <LiaisonList key={project.id} groups={groups} projectId={project.id} current={project.current} />
        : <EmptyState>No clubs on this project&apos;s list yet.</EmptyState>}
    </ReviewPage>
  );
}
