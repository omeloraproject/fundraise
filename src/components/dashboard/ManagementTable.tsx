"use client";
import { useState } from "react";
import {
  ReviewPage, PageHeader, ReviewPager,
  DataTable, DataRow, DataCell
} from "@omelora/sunrise";

export function ManagementTable({ title, headers, rows }: {
  title: string;
  headers: string[];
  rows: { id: string; cells: string[]; href?: string }[];
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const filtered = rows.filter(r =>
    r.cells.join(" ").toLowerCase().includes(search.toLowerCase())
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / 25));
  const current = Math.min(page, pageCount);

  return (
    <ReviewPage>
      <PageHeader title={title} />
      <input className="h-11 w-full rounded-full bg-muted px-5 text-sm sm:max-w-xs"
        aria-label={"Search " + title} placeholder={"Search " + title.toLowerCase()}
        value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
      <DataTable headers={headers}>
        {!filtered.length && (
          <tr><td colSpan={headers.length} className="p-10 text-center text-muted-foreground">
            No records found.
          </td></tr>
        )}
        {filtered.slice((current - 1) * 25, current * 25).map(r => (
          <DataRow key={r.id}>
            {r.cells.map((cell, i) => <DataCell key={i}>{i === 0 && r.href ? <a className="font-medium hover:underline" href={r.href}>{cell}</a> : cell || "Not provided"}</DataCell>)}
          </DataRow>
        ))}
      </DataTable>
      <ReviewPager page={current} pageCount={pageCount} onPageChange={setPage} />
    </ReviewPage>
  );
}
