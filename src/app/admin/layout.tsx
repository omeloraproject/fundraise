import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ToastProvider } from "@omelora/sunrise";
import type { ReactNode } from "react";

export default async function AdminLayout({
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

  if (!admins.includes(email)) redirect("/dashboard");

  return (
    <DashboardShell email={email} name={session?.user?.name} admin>
      <ToastProvider>{children}</ToastProvider>
    </DashboardShell>
  );
}
