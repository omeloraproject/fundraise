"use client";
import Link from "next/link";
import { DataCell, DataRow } from "@omelora/sunrise";
import { AdminTable } from "@/components/dashboard/AdminTable";
import { ClubPageLink } from "@/components/dashboard/ClubPageLink";
import { formatUsd } from "@/lib/format";

type Row = { id: string; teamId: string; club: string; idea: string; method: string; date: string; goal: number; raised: number; page: { slug: string; code: string } | null };

export function FundraisersTable({ fundraisers, query }: {
  fundraisers: Row[];
  /** "?project=…" when this isn't the current project. */
  query: string;
}) {
  return (
    <AdminTable
      rows={fundraisers}
      headers={["Club", { label: "Idea", hideBelow: "sm" }, { label: "Date", hideBelow: "sm" }, { label: "Goal", hideBelow: "md" }, "Verified", { label: "Page", hideBelow: "sm" }]}
      searchLabel="Search fundraisers"
      searchText={f => [f.club, f.idea, f.method].join(" ")}
      empty="No fundraisers yet."
    >
      {f => (
        <DataRow key={f.id}>
          <DataCell className="font-medium">
            {f.teamId ? <Link className="hover:underline" href={"/admin/teams/" + f.teamId + query}>{f.club}</Link> : <>{f.club}<p className="text-sm font-normal text-muted-foreground">Not registered yet</p></>}
            <p className="text-sm font-normal text-muted-foreground sm:hidden">{f.date}</p>
            {f.teamId ? <div className="mt-2 sm:hidden"><ClubPageLink short teamId={f.teamId} page={f.page} /></div> : null}
          </DataCell>
          <DataCell muted hideBelow="sm"><p className="line-clamp-2 max-w-sm">{f.idea || f.method || "No idea added"}</p></DataCell>
          <DataCell muted hideBelow="sm" className="whitespace-nowrap">{f.date || "Not set"}</DataCell>
          <DataCell muted hideBelow="md">{f.goal ? formatUsd(f.goal) : "Not set"}</DataCell>
          <DataCell>{formatUsd(f.raised)}</DataCell>
          <DataCell hideBelow="sm">{f.teamId ? <ClubPageLink short teamId={f.teamId} page={f.page} /> : null}</DataCell>
        </DataRow>
      )}
    </AdminTable>
  );
}
