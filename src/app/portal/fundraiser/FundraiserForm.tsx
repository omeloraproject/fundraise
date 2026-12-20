"use client";
import { dateRange } from "@/lib/format";
import { useState } from "react";
import { Button, Input, Select, Textarea } from "@omelora/sunrise";
import { METHOD_LABELS } from "@/lib/fundraise/methods";
import { saveFundraiser } from "./actions";

export function FundraiserForm({ id, editable, idea, method, goal, date, min, max, onCancel, onSaved, onSaving, onSaveFailed, compact = false }: {
  id: string;
  editable: boolean;
  idea: string;
  method: string;
  goal: number;
  date: string;
  /** The project's first and last day. */
  min: string;
  max: string;
  compact?: boolean;
  onCancel?: () => void;
  onSaved?: () => void;
  onSaving?: (form: FormData) => void;
  onSaveFailed?: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setResult(null);
    onSaving?.(form);

    const answer = await saveFundraiser(form).catch(() => ({
      ok: false,
      message: "Couldn't save that. Check your connection and try again."
    }));

    setResult(answer);

    if (answer.ok) {
      onSaved?.();
    } else {
      onSaveFailed?.(answer.message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} onChange={() => setResult(null)} className={compact ? "mt-2" : "mt-6 border-t border-border pt-5"}>
      <input type="hidden" name="id" value={id} />
      <fieldset disabled={!editable || busy} className="flex flex-col gap-5">
        <Textarea label="Fundraiser idea" name="idea" required maxLength={2000} defaultValue={idea} />
        <Select label="How you'll raise money" name="method" defaultValue={method}>
          {Object.entries(METHOD_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Goal in dollars" name="goal" inputMode="decimal" required defaultValue={String(goal)} />
          <Input label="Event date" hint={min && max ? dateRange(min, max) : undefined} name="date" type="date" min={min || undefined} max={max || undefined} defaultValue={date} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size={compact ? "sm" : "md"}>
            {busy ? "Saving…" : "Save changes"}
          </Button>
          {onCancel && (
            <Button type="button" variant="outline" size="sm"
              disabled={busy} onClick={onCancel}>
              Cancel
            </Button>
          )}
          <p role="status" className={"text-sm font-medium " + (result?.ok === false ? "text-destructive" : "text-green-700")}>{result?.message}</p>
        </div>
      </fieldset>
    </form>
  );
}
