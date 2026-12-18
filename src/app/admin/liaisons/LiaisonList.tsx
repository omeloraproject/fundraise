"use client";
import { startTransition, useOptimistic } from "react";
import { ChevronDown } from "lucide-react";
import { Badge, Button, Textarea, useToast } from "@omelora/sunrise";
import { CopyButton } from "@/components/dashboard/CopyButton";
import type { LiaisonGroup } from "@/lib/fundraise/admin-data";
import { clubLink } from "@/lib/fundraise/club-links";
import { markLinksSent } from "../actions";

type Club = LiaisonGroup["clubs"][number];
const plural = (n: number) => `${n} ${n === 1 ? "club" : "clubs"}`;

function message(name: string, clubs: Club[]) {
  return `Hi ${name.split(" ")[0]}, here are the links for your clubs, please send them to the clubs so they can get set up on our platform:\n\n` +
    clubs.map(c => `${c.name}: ${clubLink(c.id)}`).join("\n");
}

export function LiaisonList({ groups, projectId, current }: {
  groups: LiaisonGroup[];
  projectId: string;
  /** Links only work for the current project. */
  current: boolean;
}) {
  const { push } = useToast();
  // Show the change right away. If saving fails, it goes back by itself.
  const [sent, setSent] = useOptimistic(
    new Map(groups.flatMap(g => g.clubs.map(c => [c.id, !!c.sentOn] as const))),
    (now, change: { ids: string[]; sent: boolean }) => new Map([...now, ...change.ids.map(id => [id, change.sent] as const)])
  );

  function mark(ids: string[], value: boolean) {
    startTransition(async () => {
      setSent({ ids, sent: value });
      try {
        await markLinksSent(projectId, ids, value);
      } catch {
        push("Couldn't save that. Try again.", "error");
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {groups.map(group => {
        const open = group.clubs.filter(c => c.status !== "Registered");
        const registered = group.clubs.length - open.length;
        const ready = open.filter(c => c.hasTeam);
        const noTeam = open.filter(c => !c.hasTeam);
        const left = ready.filter(c => !sent.get(c.id));
        const allSent = ready.length > 0 && left.length === 0;
        return (
          <details key={group.id || "none"} className="group rounded-xl border border-border bg-background">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl p-5 hover:bg-muted group-open:rounded-b-none [&::-webkit-details-marker]:hidden">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-foreground">{group.id ? group.name || "Unnamed liaison" : "Clubs with no liaison"}</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {[group.division, plural(group.clubs.length), `${registered} of ${group.clubs.length} registered`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {!open.length ? <Badge variant="success">All registered</Badge>
                  : allSent ? <Badge variant="success">Sent</Badge>
                  : left.length < ready.length ? <Badge>{ready.length - left.length} sent</Badge>
                  : <Badge variant="outline">Not sent</Badge>}
                <ChevronDown aria-hidden="true" className="h-5 w-5 text-muted-foreground transition-transform group-open:rotate-180" />
              </div>
            </summary>
            <div className="px-5 pb-5">
              {!current ? (
                <p className="text-sm text-muted-foreground">{group.clubs.map(c => c.name).join(", ")}</p>
              ) : !open.length ? (
                <p className="text-sm text-muted-foreground">Every club here is registered.</p>
              ) : group.id ? (
                <div className="space-y-3">
                  {group.email ? <p className="text-sm text-muted-foreground">Send to <span className="text-foreground">{group.email}</span></p> : null}
                  <Textarea aria-label={"Message for " + group.name} readOnly rows={Math.min(14, ready.length + 4)} value={message(group.name, ready)} />
                  <div className="flex flex-wrap gap-2">
                    <CopyButton variant="primary" text={message(group.name, ready)} label="Copy message" />
                    <Button variant="outline" size="sm" disabled={!ready.length} onClick={() => mark(ready.map(c => c.id), !allSent)}>
                      {allSent ? "Mark as not sent" : "Mark as sent"}
                    </Button>
                  </div>
                  {noTeam.length ? <p className="text-sm text-muted-foreground">Left out until you link a Team in Airtable: {noTeam.map(c => c.name).join(", ")}</p> : null}
                </div>
              ) : (
                <ul className="max-h-[420px] divide-y divide-border overflow-y-auto rounded-lg border border-border">
                  {open.map(c => (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                      <span className="text-sm font-medium text-foreground">{c.name}</span>
                      <span className="flex gap-2">
                        {c.hasTeam ? <CopyButton text={clubLink(c.id)} label="Copy link" /> : <span className="self-center text-sm text-muted-foreground">Link a Team in Airtable first</span>}
                        <Button variant={sent.get(c.id) ? "ghost" : "outline"} size="sm" onClick={() => mark([c.id], !sent.get(c.id))}>
                          {sent.get(c.id) ? "Sent · Undo" : "Mark as sent"}
                        </Button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </details>
        );
      })}
    </div>
  );
}
