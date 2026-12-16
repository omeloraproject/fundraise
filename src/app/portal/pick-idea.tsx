"use client";
import { useState } from "react";
import { Button, Input } from "@omelora/sunrise";
import { saveIdea } from "./fundraiser/actions";

/** Say what the club is doing without leaving the page. */
export function PickIdea({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const idea = String(new FormData(e.currentTarget).get("idea") ?? "");
    setBusy(true);
    const answer = await saveIdea(id, idea).catch(() => ({ ok: false, message: "Couldn't save that. Check your connection and try again." }));
    setError(answer.ok ? "" : answer.message);
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="max-w-md">
      <div className="flex items-end gap-3">
        <Input label="Your idea" name="idea" required maxLength={200} placeholder="Movie night in the gym" disabled={busy} />
        <Button type="submit" className="h-11 shrink-0" disabled={busy}>{busy ? "Saving…" : "Save idea"}</Button>
      </div>
      {error ? <p role="alert" className="mt-2 text-sm text-destructive">{error}</p> : null}
    </form>
  );
}
