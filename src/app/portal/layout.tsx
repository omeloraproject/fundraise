import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { listAllRecords, escapeFormulaString } from "@/lib/airtable";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import type { ReactNode } from "react";

export default async function PortalLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await auth();
  const email = session?.user?.email?.trim().toLowerCase();

  if (!email) redirect("/signin");

  const admins = (process.env.FUNDRAISE_ADMIN_EMAILS || "")
    .split(",")
    .map(value => value.trim().toLowerCase())
    .filter(Boolean);

  if (admins.includes(email)) redirect("/dashboard");

  // The sign-in session often has no name, so show the one the captain gave us.
  let name = session?.user?.name ?? null;
  if (!name) {
    const [captain] = await listAllRecords<{ Name?: string }>("Captains", {
      filterByFormula: `LOWER({Email})='${escapeFormulaString(email)}'`,
      fields: ["Name"],
    }).catch(() => []);
    name = (captain?.fields?.Name ?? "").trim() || null;
  }

  return (
    <DashboardShell email={email} name={name}>
      {children}
    </DashboardShell>
  );
}
