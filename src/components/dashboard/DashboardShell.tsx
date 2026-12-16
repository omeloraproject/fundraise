"use client";

import { AppShell } from "@omelora/sunrise";
import type { NavigationItem } from "@omelora/sunrise";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";
import { BookOpen, CalendarDays, ClipboardList, HandHeart, Home, Link2, MessageCircle, Users, Wallet } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

const adminNavigation: NavigationItem[] = [
  { label: "Overview", path: "/admin", icon: Home, exact: true },
  { label: "Recruitment", path: "/admin/recruitments", icon: ClipboardList },
  { label: "Liaisons", path: "/admin/liaisons", icon: Link2 },
  { label: "Teams", path: "/admin/teams", icon: Users },
  { label: "Fundraisers", path: "/admin/fundraisers", icon: CalendarDays },
  { label: "Donations", path: "/admin/donations", icon: Wallet },
  { label: "Chats", path: "/admin/chats", icon: MessageCircle },
];

const clubNavigation: NavigationItem[] = [
  { label: "Overview", path: "/portal", icon: Home, exact: true },
  { label: "My Fundraiser", path: "/portal/fundraiser", icon: HandHeart, aliases: ["/portal/poster", "/portal/results", "/portal/change"] },
  { label: "My Team", path: "/portal/team", icon: Users },
  { label: "Send Money", path: "/portal/funds", icon: Wallet },
  { label: "Resources", path: "/portal/resources", icon: BookOpen },
];

/** Loads each admin page ahead of the click, and stays on the project you picked. */
function AdminLink({ href, ...props }: ComponentProps<typeof Link>) {
  const project = useSearchParams().get("project");
  const keep = project && href !== "/admin" && href !== "/admin/chats" ? "?project=" + encodeURIComponent(project) : "";
  return <Link {...props} href={href + keep} prefetch />;
}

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
      link={admin ? AdminLink : Link}
      displayName={displayName}
      email={email}
      initials={initials || "?"}
      onSignOut={() => void signOut({ redirectTo: "/signin" })}
    >
      {children}
    </AppShell>
  );
}
