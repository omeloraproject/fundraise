"use client";
import { useState } from "react";
import { Button, Input } from "@omelora/sunrise";
import { dateRange } from "@/lib/format";
import { moveDate } from "./change/actions";

/** Choose the event date without leaving the page. */
export function PickDate({ id, min, max }: { id: string; min: string; max: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const date = String(new FormData(e.currentTarget).get("date") ?? "");
    setBusy(true);
    const answer = await moveDate(id, date).catch(() => ({ ok: false, message: "Couldn't save that. Check your connection and try again." }));
    setError(answer.ok ? "" : answer.message);
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="max-w-sm">
      <p className="mb-3 text-sm text-muted-foreground">{dateRange(min, max)}</p>
      <div className="flex items-end gap-3">
        <Input label="Event date" name="date" type="date" required min={min} max={max || undefined} disabled={busy} />
        <Button type="submit" className="h-11 shrink-0" disabled={busy}>{busy ? "Saving…" : "Save date"}</Button>
      </div>
      {error ? <p role="alert" className="mt-2 text-sm text-destructive">{error}</p> : null}
    </form>
  );
}
