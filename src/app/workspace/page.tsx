import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { accessibleTeams } from "@/lib/phase2/access";
import { projectRecords, str } from "@/lib/phase2/project-data";
import { ReviewPage, PageHeader } from "@omelora/sunrise";

export default async function Workspace() {
  const session = await auth();
  const email = session?.user?.email?.trim().toLowerCase();
  if (!email) redirect("/signin");

  const admins = (process.env.FUNDRAISE_ADMIN_EMAILS || "")
    .split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  if (admins.includes(email)) redirect("/admin");

  if ((await accessibleTeams(email)).length) redirect("/portal");

  const applications = (await projectRecords("Recruitments"))
    .filter(r => str(r.fields.Key).startsWith("application:") &&
      str(r.fields["Applicant Email"]).trim().toLowerCase() === email);

  return (
    <ReviewPage>
      <PageHeader title="Your registration" />
      {applications.map(a => (
        <div key={a.id} className="rounded-lg border border-border p-4">
          <p className="font-medium">{str(a.fields["Club Name"])}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {str(a.fields["Recruitment Status"])}
          </p>
        </div>
      ))}
      {!applications.length && <p>You have not registered a club yet.</p>}
      <a className="text-sm font-medium underline" href="/teams/register">
        Register your club
      </a>
    </ReviewPage>
  );
}
