"use client";

import { AppShell } from "@omelora/sunrise";
import type { NavigationItem } from "@omelora/sunrise";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Home, ClipboardList, Users, CalendarDays, Wallet } from "lucide-react";
import type { ReactNode } from "react";

const adminNavigation: NavigationItem[] = [
  { label: "Overview", path: "/admin", icon: Home, exact: true },
  { label: "Recruitments", path: "/admin/recruitments", icon: ClipboardList },
  { label: "Teams", path: "/admin/teams", icon: Users },
  { label: "Fundraisers", path: "/admin/fundraisers", icon: CalendarDays },
  { label: "Donations", path: "/admin/donations", icon: Wallet },
];

const clubNavigation: NavigationItem[] = [
  { label: "Overview", path: "/portal", icon: Home, exact: true },
  { label: "Submit Funds", path: "/portal/funds", icon: Wallet },
  { label: "My Fundraiser", path: "/portal/fundraiser", icon: Wallet },
  { label: "My Team", path: "/portal/team", icon: Users },
  { label: "Resources", path: "/portal/resources", icon: ClipboardList },
];

export function DashboardShell({
  children,
  email,
  name,
  admin = false,
}: {
  children: ReactNode;
  email: string;
  name?: string | null;
  admin?: boolean;
}) {
  const pathname = usePathname();
  const displayName = name || email.split("@")[0];
  const initials = displayName
    .split(/[ ._-]+/)
    .map(part => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <AppShell
      appName="Fundraise"
      subtitle={admin ? "Administration" : "Club Portal"}
      logoUrl="https://images.fillout.com/orgid-737092/flowpublicid-uti4bix9xv/widgetid-default/uLyhUKhp6oTaSjVFoLd2M8/LOGO.png"
      pathname={pathname}
      navItems={admin ? adminNavigation : clubNavigation}
      displayName={displayName}
      email={email}
      initials={initials || "?"}
      onSignOut={() => void signOut({ redirectTo: "/signin" })}
    >
      {children}
    </AppShell>
  );
}
