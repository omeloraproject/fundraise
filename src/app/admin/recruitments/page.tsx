import { after } from "next/server";
import { ReviewPage } from "@omelora/sunrise";
import { AdminHeader } from "@/components/dashboard/AdminHeader";
import { LinksNotice } from "@/components/dashboard/LinksNotice";
import { requireFundraiseAdmin } from "@/lib/fundraise/admin";
import { getClubOptions, getClubs, pickProject } from "@/lib/fundraise/admin-data";
import { RecruitmentTable } from "./RecruitmentTable";

export default async function RecruitmentPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  await requireFundraiseAdmin();
  const { projects, project } = await pickProject(searchParams);
  const clubs = await getClubs(project.id);
  // Someone typed in a club name, so get the full club list ready for the match.
  if (clubs.some(c => c.waiting.some(w => !w.teamId))) after(() => getClubOptions().catch(() => null));

  return (
    <ReviewPage>
      <AdminHeader title="Recruitment" projects={projects} projectId={project.id} />
      <LinksNotice project={project} />
      <RecruitmentTable key={project.id} clubs={clubs} current={project.current} />
    </ReviewPage>
  );
}
