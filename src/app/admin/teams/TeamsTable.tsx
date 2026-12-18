"use client";
import Link from "next/link";
import { DataCell, DataRow } from "@omelora/sunrise";
import { AdminTable } from "@/components/dashboard/AdminTable";
import { CopyButton } from "@/components/dashboard/CopyButton";
import { MilestoneButton } from "@/components/dashboard/MilestoneButton";
import { formatUsd } from "@/lib/format";

type Row = { id: string; name: string; captains: string; raised: number; booked: string; kickoff: string; funds: string;
  /** Where they are after the event, such as "Waiting to hear how it went". */
  note: string;
  /** Their private "How did it go?" link, while we still need an answer on an earlier project. */
  resultsLink: string;
  /** Such as "Needs help" or "Cancelled", or empty. */
  status: string };

export function TeamsTable({ teams, query }: {
  teams: Row[];
  /** "?project=…" when this isn't the current project. */
  query: string;
}) {
  return (
    <AdminTable
      rows={teams}
      headers={["Club", { label: "Captains", hideBelow: "md" }, { label: "Kickoff call", hideBelow: "sm" }, { label: "Funds", hideBelow: "sm" }, ...(query ? [{ label: "How did it go?", hideBelow: "sm" as const }] : []), { label: "Verified", hideBelow: "sm" }]}
      searchLabel="Search teams"
      searchText={t => t.name + " " + t.captains}
      empty="No clubs have registered yet."
    >
      {t => (
        <DataRow key={t.id}>
          <DataCell className="font-medium">
            <Link className="hover:underline" href={"/admin/teams/" + t.id + query}>{t.name}</Link>
            {t.status ? <p className="mt-0.5 text-sm font-normal text-muted-foreground">{t.status}</p> : null}
            <div className="mt-3 space-y-2 font-normal sm:hidden">
              <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Kickoff call</span><MilestoneButton teamId={t.id} milestone="kickoff" label="Mark completed" date={t.kickoff} /></div>
              <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Funds</span><MilestoneButton teamId={t.id} milestone="funds" label="Mark submitted" date={t.funds} /></div>
              {t.note ? <p className="text-right text-sm text-muted-foreground">{t.note}</p> : null}
              {t.resultsLink ? <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">How did it go?</span><CopyButton text={t.resultsLink} label="Copy form link" /></div> : null}
              <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">Verified</span>{formatUsd(t.raised)}</div>
            </div>
          </DataCell>
          <DataCell muted hideBelow="md">{t.captains || "—"}</DataCell>
          <DataCell hideBelow="sm">
            <MilestoneButton teamId={t.id} milestone="kickoff" label="Mark completed" date={t.kickoff} />
            {!t.kickoff && t.booked ? <p className="mt-1 text-sm text-muted-foreground">They booked a call</p> : null}
          </DataCell>
          <DataCell hideBelow="sm">
            <MilestoneButton teamId={t.id} milestone="funds" label="Mark submitted" date={t.funds} />
            {t.note ? <p className="mt-1 text-sm text-muted-foreground">{t.note}</p> : null}
          </DataCell>
          {query ? <DataCell hideBelow="sm">{t.resultsLink ? <CopyButton text={t.resultsLink} label="Copy form link" /> : <span className="text-muted-foreground">Answered or closed</span>}</DataCell> : null}
          <DataCell muted hideBelow="sm">{formatUsd(t.raised)}</DataCell>
        </DataRow>
      )}
    </AdminTable>
  );
}
