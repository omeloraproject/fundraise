"use client";
import { dateRange } from "@/lib/format";
import { useState } from "react";
import { Button, Input, Notice, Textarea } from "@omelora/sunrise";
import { askForHelp, askToCancel, keepGoing, moveDate } from "./actions";

type Choice = "date" | "help" | "cancel";

/** One question, then just the box that goes with the answer. */
export function ChangeForm({ id, date, dateText, min, max, canMove, canChangePlans, help, cancel }: {
  id: string;
  date: string;
  /** The date written out, like "February 5, 2027". */
  dateText: string;
  min: string;
  max: string;
  canMove: boolean;
  canChangePlans: boolean;
  /** What they've already sent and are waiting on. */
  help: string;
  cancel: string;
}) {
  const [choice, setChoice] = useState<Choice | "">("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const choices: [Choice, string, string][] = [];
  if (canMove) choices.push(["date", date ? "Move our date" : "Pick a date", dateText ? `It's ${dateText} now` : "You haven't picked one yet"]);
  choices.push(["help", "Ask for help", "Stuck on something? We'll get back to you"]);
  if (canChangePlans && !cancel) choices.push(["cancel", "Cancel our fundraiser", "We'll talk with you before anything closes"]);

  async function send(action: () => Promise<{ ok: boolean; message: string }>) {
    setBusy(true);
    setResult(null);
    const answer = await action().catch(() => ({ ok: false, message: "Couldn't save that. Check your connection and try again." }));
    setResult(answer);
    if (answer.ok) setChoice("");
    setBusy(false);
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get(choice) ?? "");
    void send(() => choice === "date" ? moveDate(id, value) : choice === "cancel" ? askToCancel(id, value) : askForHelp(id, value));
  }

  return (
    <div className="space-y-5">
      {result?.ok ? <Notice tone="success">{result.message}</Notice> : null}
      {cancel ? (
        <div className="rounded-lg border border-border p-4">
          <p className="text-sm font-medium text-foreground">You asked to cancel</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{cancel}</p>
          <Button className="mt-3" type="button" size="sm" variant="outline" disabled={busy} onClick={() => void send(() => keepGoing(id))}>Never mind, keep it going</Button>
        </div>
      ) : null}
      {help ? (
        <div className="rounded-lg border border-border p-4">
          <p className="text-sm font-medium text-foreground">You asked for help</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{help}</p>
        </div>
      ) : null}

      <form onSubmit={submit}>
        <fieldset disabled={busy} className="space-y-5">
          <legend className="sr-only">What changed?</legend>
          <div className="!mt-0 space-y-3">
            {choices.map(([value, label, hint]) => (
              <label key={value} className="flex cursor-pointer items-start gap-3 rounded-lg border border-input p-4 hover:bg-muted has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
                <input type="radio" name="choice" value={value} checked={choice === value} className="mt-0.5 h-4 w-4 accent-primary"
                  onChange={() => { setChoice(value); setResult(null); }} />
                <span>
                  <span className="block text-sm font-medium text-foreground">{label}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span>
                </span>
              </label>
            ))}
          </div>

          {choice === "date" ? <Input key="date" label="New date" hint={dateRange(min, max)} name="date" type="date" min={min} max={max || undefined} required defaultValue={date >= min ? date : ""} /> : null}
          {choice === "help" ? <Textarea key="help" label="What do you need?" name="help" rows={4} required maxLength={2000} defaultValue={help} placeholder="Our school hasn't approved the date yet. What should we do?" /> : null}
          {choice === "cancel" ? <Textarea key="cancel" label="What happened?" hint="A sentence is enough. We might be able to help." name="cancel" rows={4} required maxLength={2000} /> : null}
          {result && !result.ok ? <p role="alert" className="text-sm text-destructive">{result.message}</p> : null}
          {choice ? <Button type="submit" size="lg">{busy ? "Saving…" : choice === "date" ? "Save new date" : choice === "cancel" ? "Ask to cancel" : "Send"}</Button> : null}
        </fieldset>
      </form>
    </div>
  );
}
