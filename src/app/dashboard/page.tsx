import { ownApplications } from "@/lib/fundraise/own-applications";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { accessibleTeams } from "@/lib/fundraise/access";
import { escapeFormulaString, listAllRecords } from "@/lib/airtable";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ToastProvider } from "@omelora/sunrise";
import AdminHome from "@/components/home/AdminHome";
import ClubHome from "@/components/home/ClubHome";
import RegistrationStatus from "@/components/home/RegistrationStatus";

export const metadata = {
  title: "Home",
};

export default async function Dashboard() {
  const session = await auth();
  const email = session?.user?.email?.trim().toLowerCase();

  if (!email) redirect("/signin");

  const admins = (process.env.FUNDRAISE_ADMIN_EMAILS || "")
    .split(",")
    .map(value => value.trim().toLowerCase())
    .filter(Boolean);

  if (admins.includes(email)) {
    return (
      <DashboardShell email={email} name={session?.user?.name} admin>
        <ToastProvider>
          <AdminHome />
        </ToastProvider>
      </DashboardShell>
    );
  }

  const hasTeams = (await accessibleTeams(email)).length > 0;
  const applications = await ownApplications();

  if (!hasTeams && !applications.length) {
    return <RegistrationStatus />;
  }

  let name = session?.user?.name ?? null;

  if (!name) {
    const [captain] = await listAllRecords<{ Name?: string }>("Captains", {
      filterByFormula: `LOWER({Email})='${escapeFormulaString(email)}'`,
      fields: ["Name"],
    }).catch(() => []);

    name = (captain?.fields?.Name ?? "").trim() || null;
  }

  return (
    <DashboardShell email={email} name={name} pendingOnly={!hasTeams}>
      <ClubHome hasTeams={hasTeams} name={name} />
    </DashboardShell>
  );
}
