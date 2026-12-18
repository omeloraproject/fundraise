"use client";
import { startTransition, useEffect, useOptimistic, useRef, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import {
  Badge, Button, DataCell, DataRow, DetailField, Input, ReviewDialog, Select, useToast
} from "@omelora/sunrise";
import { AdminTable } from "@/components/dashboard/AdminTable";
import { CopyButton } from "@/components/dashboard/CopyButton";
import type { ClubStatus, TargetedClub } from "@/lib/fundraise/admin-data";
import { longDate } from "@/lib/format";
import { clubLink } from "@/lib/fundraise/club-links";
import { methodLabel } from "@/lib/fundraise/methods";
import { decideSignUp, loadClubs } from "./actions";

type Decision = "approve" | "reject";
type ClubOption = { id: string; name: string; location: string };

const STATUSES: ClubStatus[] = ["Not contacted", "Link sent", "Signed up", "Registered"];

function Status({ status }: { status: ClubStatus }) {
  const variant = status === "Registered" ? "success" : status === "Signed up" ? "primary" : status === "Not contacted" ? "outline" : "default";
  return <Badge variant={variant}>{status}</Badge>;
}

export function RecruitmentTable({ clubs: saved, current }: {
  clubs: TargetedClub[];
  /** Links only work for the current project. */
  current: boolean;
}) {
  const [filter, setFilter] = useState("All");
  const [openId, setOpenId] = useState("");
  const { push } = useToast();
  // Sign-ups you just decided on. The list changes right away and saving finishes
  // behind it. If saving fails, the sign-up comes back by itself.
  const [decided, setDecided] = useOptimistic(
    {} as Record<string, Decision>,
    (now, change: { id: string; decision: Decision }) => ({ ...now, [change.id]: change.decision })
  );

  function decide(id: string, decision: Decision, teamId: string) {
    setOpenId("");
    startTransition(async () => {
      setDecided({ id, decision });
      const result = await decideSignUp({ applicationId: id, decision, teamId: teamId || undefined })
        .catch(() => ({ ok: false, message: "Couldn't save. Check your connection and try again." }));
      push(result.message, result.ok ? "success" : "error");
    });
  }

  const clubs = saved.flatMap((c): TargetedClub[] => {
    const waiting = c.waiting.filter(w => !decided[w.id]);
    if (waiting.length === c.waiting.length) return [c];
    if (c.waiting.some(w => decided[w.id] === "approve")) return [{ ...c, waiting, status: "Registered" }];
    if (waiting.length) return [{ ...c, waiting }];
    return c.targeted ? [{ ...c, waiting, status: c.sentOn ? "Link sent" : "Not contacted" }] : [];
  });
  const open = clubs.find(c => c.id === openId);
  const count = (status: string) => status === "All" ? clubs.length : clubs.filter(c => c.status === status).length;

  return <>
    <AdminTable
      rows={filter === "All" ? clubs : clubs.filter(c => c.status === filter)}
      headers={["Club", { label: "Liaison", hideBelow: "md" }, { label: "Status", hideBelow: "sm" }, ""]}
      filters={["All", ...STATUSES].map(value => ({ value, label: `${value} ${count(value)}` }))}
      filter={filter}
      onFilter={setFilter}
      searchLabel="Search clubs"
      searchText={c => [c.name, c.location, c.liaison, ...c.waiting.map(w => w.applicant + " " + w.email)].join(" ")}
      empty={filter === "All" ? "No clubs on this project's list yet." : `No clubs are marked "${filter}".`}
    >
      {c => (
        <DataRow key={c.id}>
          <DataCell className="font-medium">
            {c.name}
            {c.location ? <p className="text-sm font-normal text-muted-foreground">{c.location}</p> : null}
            <div className="mt-1.5 sm:hidden"><Status status={c.status} /></div>
          </DataCell>
          <DataCell muted hideBelow="md">{c.liaison || "None"}</DataCell>
          <DataCell hideBelow="sm"><Status status={c.status} /></DataCell>
          <DataCell className="text-right">
            {c.waiting.length
              ? <Button size="sm" onClick={() => setOpenId(c.id)}>Review</Button>
              : !current || c.status === "Registered" ? null
              : c.hasTeam ? <CopyButton text={clubLink(c.id)} label="Copy link" />
              : <span className="text-sm text-muted-foreground">Link a Team in Airtable first</span>}
          </DataCell>
        </DataRow>
      )}
    </AdminTable>
    {open?.waiting[0] ? <SignUpDialog key={open.waiting[0].id} club={open} onClose={() => setOpenId("")} onDecide={decide} /> : null}
  </>;
}

function SignUpDialog({ club, onClose, onDecide }: {
  club: TargetedClub;
  onClose: () => void;
  onDecide: (id: string, decision: Decision, teamId: string) => void;
}) {
  const signUp = club.waiting[0];
  const [teamId, setTeamId] = useState(signUp.teamId);
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState<ClubOption[] | null>(null);
  const query = search.trim().toLowerCase();
  const matched = !!signUp.teamId;
  const [declining, setDeclining] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Keep the keyboard inside the pop-up: focus starts here, Tab loops, Escape closes.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const dialog = box.current?.querySelector("dialog");
    const items = () => [...(dialog?.querySelectorAll<HTMLElement>("button:not(:disabled),input,select") ?? [])];
    items()[0]?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab") return;
      const all = items();
      const edge = e.shiftKey ? all[0] : all[all.length - 1];
      if (document.activeElement !== edge && dialog?.contains(document.activeElement)) return;
      e.preventDefault();
      (e.shiftKey ? all[all.length - 1] : all[0])?.focus();
    }
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); opener?.focus(); };
    // Only when the pop-up opens and closes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (matched) return;
    let closed = false;
    loadClubs().catch(() => []).then(clubs => { if (!closed) setOptions(clubs); });
    return () => { closed = true; };
  }, [matched]);

  return (
    <div ref={box}><ReviewDialog
      title={club.name}
      badges={<Status status={club.status} />}
      onClose={onClose}
      footer={
        <div className="grid grid-cols-2 gap-3 border-t border-border px-6 py-4">
          <Button variant="destructive" size="lg" className="w-full" onClick={() => declining ? onDecide(signUp.id, "reject", teamId) : setDeclining(true)}>
            <XCircle className="h-5 w-5" /> {declining ? "Yes, decline" : "Decline"}
          </Button>
          <Button size="lg" className="w-full" disabled={!teamId} onClick={() => onDecide(signUp.id, "approve", teamId)}>
            <CheckCircle2 className="h-5 w-5" /> Approve
          </Button>
        </div>
      }
    >
      {club.status === "Registered" ? <p className="mb-4 text-sm text-muted-foreground">This club is already in. Approving adds {signUp.applicant} as another captain.</p> : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <DetailField label="Name" value={signUp.applicant} />
        <DetailField label="Email" value={signUp.email} />
        <DetailField label="Location" value={club.location} />
        <DetailField label="Signed up" value={longDate(signUp.submitted, "short")} />
        <DetailField label="How they'll raise money" value={methodLabel(signUp.method)} />
        <DetailField label="Event date" value={longDate(signUp.eventDate, "short") || "Not decided"} />
        <DetailField label="Goal" value={"$" + signUp.goal.toLocaleString("en-US")} />
      </div>
      <div className="mt-6">
        <DetailField label="Fundraiser idea">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">{signUp.idea || "—"}</p>
        </DetailField>
      </div>
      {!signUp.teamId ? (
        <div className="mt-6 space-y-4 border-t border-border pt-4">
          <Input label="They typed in their club's name. Is it one we have?" name="club-search" placeholder="Search clubs"
            value={search} onChange={e => setSearch(e.target.value)} />
          <Select label="Club" name="club" value={teamId} onChange={e => setTeamId(e.target.value)}>
            <option value="">{options ? "Choose a club" : "Loading clubs…"}</option>
            <option value="new">Add as a new club</option>
            {(options ?? [])
              .filter(o => o.id === teamId || `${o.name} ${o.location}`.toLowerCase().includes(query))
              .slice(0, 50)
              .map(o => <option key={o.id} value={o.id}>{[o.name, o.location].filter(Boolean).join(", ")}</option>)}
          </Select>
        </div>
      ) : null}
    </ReviewDialog></div>
  );
}
