"use client";
import { useState, useTransition } from "react";
import { Button, useToast } from "@omelora/sunrise";
import { answerRequest } from "@/app/admin/actions";

/** Call off a club's fundraiser, such as a sign-up that isn't real. It can be brought back. */
export function CancelClub({ teamId, club }: { teamId: string; club: string }) {
  const { push } = useToast();
  const [asking, setAsking] = useState(false);
  const [busy, start] = useTransition();

  const cancel = () => start(async () => {
    try {
      await answerRequest(teamId, "cancel");
      push(`${club} is cancelled. You can bring it back here.`, "success");
    } catch {
      push("Couldn't save that. Try again.", "error");
    }
  });

  if (!asking) return <Button variant="ghost" size="sm" onClick={() => setAsking(true)}>Cancel this fundraiser</Button>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-sm text-foreground">Their page stops taking gifts and captains can&apos;t make changes. Cancel it?</p>
      <Button variant="outline" size="sm" disabled={busy} onClick={cancel}>Yes, cancel it</Button>
      <Button variant="ghost" size="sm" disabled={busy} onClick={() => setAsking(false)}>Keep it</Button>
    </div>
  );
}
