import "server-only";
import type { ClubRequest } from "@/components/dashboard/ClubRequests";
import type { Team } from "./admin-data";
import { longDate, money } from "./project-data";

/** A team's open requests, ready to show. */
export function clubRequests(t: Team): ClubRequest[] {
  const { help, cancel, cancelled, cancelReason } = t.requests;
  const shared = { teamId: t.id, club: t.name, emails: t.emails.join(","), raised: t.raised ? money(t.raised) : "" };
  return [
    ...(help ? [{ ...shared, kind: "help" as const, note: help.note, date: "Asked " + longDate(help.askedOn, "short") }] : []),
    ...(cancel ? [{ ...shared, kind: "cancel" as const, note: cancel.note, date: "Asked " + longDate(cancel.askedOn, "short") }] : []),
    ...(cancelled ? [{ ...shared, kind: "cancelled" as const, note: cancelReason, date: longDate(cancelled, "short") }] : []),
  ];
}
