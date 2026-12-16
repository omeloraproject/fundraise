"use client";
import { useState } from "react";
import type { ReactNode } from "react";
import { DataTable, EmptyState, ReviewPager, ReviewToolbar } from "@omelora/sunrise";

const PAGE_SIZE = 25;

/** A searchable, paged table. Search matches what `searchText` returns. */
export function AdminTable<T>({ rows, headers, searchLabel, searchText, empty, filters, filter, onFilter, children }: {
  rows: T[];
  headers: Parameters<typeof DataTable>[0]["headers"];
  searchLabel: string;
  searchText: (row: T) => string;
  /** Shown when there is nothing to list yet. */
  empty: string;
  filters?: { value: string; label: string }[];
  filter?: string;
  onFilter?: (value: string) => void;
  children: (row: T) => ReactNode;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const query = search.trim().toLowerCase();
  const found = query ? rows.filter(r => searchText(r).toLowerCase().includes(query)) : rows;
  const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);

  return (
    <div className="min-w-0">
      <ReviewToolbar
        options={filters}
        value={filter}
        onValueChange={value => { onFilter?.(value); setPage(1); }}
        search={search}
        searchLabel={searchLabel}
        onSearchChange={value => { setSearch(value); setPage(1); }}
      />
      {!found.length ? <EmptyState>{query ? "Nothing matches your search." : empty}</EmptyState> : <>
        <DataTable headers={headers}>
          {found.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map(children)}
        </DataTable>
        <ReviewPager page={current} pageCount={pageCount} onPageChange={setPage} />
      </>}
    </div>
  );
}
