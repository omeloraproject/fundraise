"use client";
import { Fragment, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ReviewPage, PageHeader, ReviewToolbar, ReviewPager,
  DataTable, DataRow, DataCell, Button
} from "@omelora/sunrise";
import { decideApplication } from "./actions";

type Application = {
  id: string; club: string; location: string;
  applicant: string; email: string; status: string;
  submitted: string; method: string; eventDate: string;
  goal: number; proposal: string; teamId: string;
};

export function RecruitmentTable({ applications, teams, writesEnabled }: {
  applications: Application[];
  teams: { id: string; name: string }[];
  writesEnabled: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState("Pending review");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [teamId, setTeamId] = useState("");
  const [teamSearch, setTeamSearch] = useState("");
  const [message, setMessage] = useState("");
  const [busy, startTransition] = useTransition();

  const filtered = applications.filter(a =>
    (status === "All" || a.status === status) &&
    [a.club, a.applicant, a.email, a.location].join(" ")
      .toLowerCase().includes(search.trim().toLowerCase())
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / 25));
  const currentPage = Math.min(page, pageCount);

  function open(a: Application) {
    setExpanded(expanded === a.id ? "" : a.id);
    setConfirmed(false);
    setTeamId(a.teamId);
    setTeamSearch("");
    setMessage("");
  }

  function decide(a: Application, decision: "approve" | "reject") {
    if (!window.confirm(decision === "approve"
      ? (teamId === "new" ? "Create this club and grant captain access?" : "Approve this application and grant captain access?")
      : "Reject this application?")) return;

    startTransition(async () => {
      const result = await decideApplication({
        applicationId: a.id,
        decision,
        affiliationConfirmed: confirmed,
        teamId
      });
      setMessage(result.message);
      if (result.ok) router.refresh();
    });
  }

  return (
    <ReviewPage>
      <PageHeader title="Recruitments" actions={
        <Button variant="outline" size="sm" onClick={() => router.refresh()}>Refresh</Button>
      } />
      <div>
        <ReviewToolbar
          options={[
            { value: "Pending review", label: "Pending" },
            { value: "Approved", label: "Approved" },
            { value: "Rejected", label: "Rejected" },
            { value: "All", label: "All" }
          ]}
          value={status}
          onValueChange={v => { setStatus(v); setPage(1); setExpanded(""); }}
          search={search}
          onSearchChange={v => { setSearch(v); setPage(1); }}
          searchLabel="Search applications"
        />
        <DataTable headers={["Club", "Applicant", "Goal", "Status", ""]}>
          {!filtered.length && (
            <tr><td colSpan={5} className="p-10 text-center text-muted-foreground">
              No matching applications.
            </td></tr>
          )}
          {filtered.slice((currentPage - 1) * 25, currentPage * 25).map(a => (
            <Fragment key={a.id}>
              <DataRow>
                <DataCell>
                  <p className="font-medium">{a.club}</p>
                  <p className="text-xs text-muted-foreground">{a.location}</p>
                </DataCell>
                <DataCell>{a.applicant}</DataCell>
                <DataCell>${a.goal.toLocaleString()}</DataCell>
                <DataCell>{a.status}</DataCell>
                <DataCell>
                  <Button variant="outline" size="sm" onClick={() => open(a)}>
                    {expanded === a.id ? "Close" : "Review"}
                  </Button>
                </DataCell>
              </DataRow>
              {expanded === a.id && (
                <tr><td colSpan={5} className="space-y-4 bg-muted/20 p-5">
                  <dl className="grid gap-3 sm:grid-cols-2">
                    {[
                      ["Email", a.email], ["Submitted", a.submitted],
                      ["Method", a.method], ["Event date", a.eventDate]
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-xs text-muted-foreground">{label}</dt>
                        <dd>{value || "Not provided"}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="whitespace-pre-wrap">{a.proposal}</p>
                  {a.status === "Pending review" && (
                    <div className="space-y-3 border-t border-border pt-4">
                      {!a.teamId && (
                        <>
                          <input className="w-full rounded-md border bg-background p-2"
                            placeholder="Find existing club" value={teamSearch}
                            onChange={e => setTeamSearch(e.target.value)} />
                          <select className="w-full rounded-md border bg-background p-2"
                            value={teamId} onChange={e => setTeamId(e.target.value)}>
                            <option value="">Select verified club</option>
                            <option value="new">Create a new verified club</option>
                            {teams.filter(t => t.id === teamId ||
                              t.name.toLowerCase().includes(teamSearch.toLowerCase()))
                              .slice(0, 50).map(t => (
                                <option key={t.id} value={t.id}>{t.name}</option>
                              ))}
                          </select>
                        </>
                      )}
                      <label className="flex items-center gap-2">
                        <input type="checkbox" checked={confirmed}
                          onChange={e => setConfirmed(e.target.checked)} />
                        I have verified the applicant and club affiliation.
                      </label>
                      <div className="flex gap-2">
                        <Button disabled={busy || !confirmed || !teamId || !writesEnabled}
                          onClick={() => decide(a, "approve")}>Approve</Button>
                        <Button variant="outline" disabled={busy || !writesEnabled}
                          onClick={() => decide(a, "reject")}>Reject</Button>
                      </div>
                      {!writesEnabled && <p className="text-xs text-muted-foreground">
                        Review actions are disabled pending integration testing.
                      </p>}
                    </div>
                  )}
                  {message && <p role="status" className="text-sm">{message}</p>}
                </td></tr>
              )}
            </Fragment>
          ))}
        </DataTable>
        <ReviewPager page={currentPage} pageCount={pageCount}
          onPageChange={v => { setPage(v); setExpanded(""); }} />
      </div>
    </ReviewPage>
  );
}
