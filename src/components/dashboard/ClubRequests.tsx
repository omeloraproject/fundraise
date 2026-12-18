"use client";
import { startTransition, useOptimistic } from "react";
import Link from "next/link";
import { Button, buttonClasses, useToast } from "@omelora/sunrise";
import { answerRequest, type RequestAnswer } from "@/app/admin/actions";

export type ClubRequest = {
  teamId: string;
  club: string;
  kind: "help" | "cancel" | "cancelled";
  note: string;
  /** Already written out, like "Jan 9, 2027". */
  date: string;
  /** Captains' emails, joined with commas. */
  emails: string;
  /** What the club has raised so far, or empty. */
  raised: string;
};
const TITLES = { help: "needs help", cancel: "wants to cancel", cancelled: "cancelled" };

/** What clubs sent from "Something changed?", with the buttons to answer. */
export function ClubRequests({ requests, linked = false }: {
  requests: ClubRequest[];
  /** Link each club's name to its page. */
  linked?: boolean;
}) {
  const { push } = useToast();
  const [shown, hide] = useOptimistic(requests, (now, done: ClubRequest) => now.filter(r => !(r.teamId === done.teamId && r.kind === done.kind)));

  function answer(request: ClubRequest, value: RequestAnswer, message: string) {
    startTransition(async () => {
      hide(request);
      try {
        await answerRequest(request.teamId, value);
        push(message, "success");
      } catch {
        push("Couldn't save that. Try again.", "error");
      }
    });
  }

  return shown.map(r => (
    <section key={r.teamId + r.kind} className="rounded-xl border border-border bg-background p-5 sm:px-6">
      <h2 className="text-base font-semibold text-foreground">
        {linked ? <Link className="hover:underline" href={"/admin/teams/" + r.teamId}>{r.club}</Link> : r.club} {TITLES[r.kind]}
      </h2>
      <p className="mt-0.5 text-sm text-muted-foreground">{r.date}{r.kind !== "help" && r.raised ? ` · ${r.raised} raised on their page` : ""}</p>
      {r.note ? <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">{r.note}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        {r.emails ? <a className={buttonClasses({ size: "sm" })} href={"mailto:" + encodeURI(r.emails)}>Email captains</a> : null}
        {r.kind === "help" ? <Button size="sm" variant="outline" onClick={() => answer(r, "helped", "Marked as handled.")}>Mark handled</Button> : null}
        {r.kind === "cancel" ? <>
          <Button size="sm" variant="outline" onClick={() => answer(r, "keep", `${r.club} is still on.`)}>Keep it going</Button>
          <Button size="sm" variant="outline" onClick={() => answer(r, "cancel", `${r.club} is cancelled. You can bring it back on its page.`)}>Cancel fundraiser</Button>
        </> : null}
        {r.kind === "cancelled" ? <Button size="sm" variant="outline" onClick={() => answer(r, "keep", `${r.club} is back on.`)}>Bring it back</Button> : null}
      </div>
    </section>
  ));
}
