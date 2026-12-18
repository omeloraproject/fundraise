"use client";
import { DataCell, DataRow, StatusBadge } from "@omelora/sunrise";
import { AdminTable } from "@/components/dashboard/AdminTable";
import { formatUsd } from "@/lib/format";

type Row = { id: string; donor: string; fundraiser: string; amount: number; date: string; status: string };

export function DonationsTable({ donations }: { donations: Row[] }) {
  return (
    <AdminTable
      rows={donations}
      headers={["Donor", { label: "Club", hideBelow: "sm" }, "Amount", { label: "Date", hideBelow: "sm" }, "Status"]}
      searchLabel="Search donations"
      searchText={d => [d.donor, d.fundraiser, d.status].join(" ")}
      empty="No donations to this project yet."
    >
      {d => (
        <DataRow key={d.id}>
          <DataCell className="font-medium">{d.donor}</DataCell>
          <DataCell muted hideBelow="sm">{d.fundraiser || "Not through a club"}</DataCell>
          <DataCell>{formatUsd(d.amount)}</DataCell>
          <DataCell muted hideBelow="sm">{d.date}</DataCell>
          <DataCell><StatusBadge status={d.status || "Unknown"} /></DataCell>
        </DataRow>
      )}
    </AdminTable>
  );
}
