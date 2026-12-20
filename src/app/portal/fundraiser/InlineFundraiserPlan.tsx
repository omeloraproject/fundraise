"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Loader2 } from "lucide-react";
import { Button } from "@omelora/sunrise";
import { METHOD_LABELS } from "@/lib/fundraise/methods";
import { FundraiserForm } from "./FundraiserForm";

type Plan = {
  idea: string;
  method: string;
  goal: number;
  date: string;
};

type Props = Plan & {
  id: string;
  editable: boolean;
  dateLabel: string;
  min: string;
  max: string;
};

function samePlan(a: Plan, b: Plan) {
  return (
    a.idea === b.idea &&
    a.method === b.method &&
    a.goal === b.goal &&
    a.date === b.date
  );
}

function formatDate(date: string) {
  if (!date) return "Not set";

  const value = new Date(date + "T00:00:00");

  if (Number.isNaN(value.getTime())) return date;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(value);
}

export function InlineFundraiserPlan(props: Props) {
  const router = useRouter();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [optimistic, setOptimistic] = useState<Plan | null>(null);
  const [draft, setDraft] = useState<Plan | null>(null);
  const [error, setError] = useState("");

  const current = optimistic ?? props;

  useEffect(() => {
    if (!saving && optimistic && samePlan(optimistic, props)) {
      setOptimistic(null);
    }
  }, [
    saving,
    optimistic,
    props.idea,
    props.method,
    props.goal,
    props.date,
  ]);

  const methodLabel =
    Object.entries(METHOD_LABELS).find(
      ([value]) => value === current.method
    )?.[1] || current.method;

  const goalLabel = current.goal > 0
    ? new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
        minimumFractionDigits: 0,
      }).format(current.goal)
    : "Not set";

  function beginSave(form: FormData) {
    const text = (name: string) =>
      String(form.get(name) ?? "").trim();

    const next = {
      idea: text("idea"),
      method: text("method"),
      goal: Number(text("goal").replace(/[$,]/g, "")),
      date: text("date"),
    };

    setDraft(next);
    setOptimistic(next);
    setSaving(true);
    setError("");
  }

  function finishSave() {
    setSaving(false);
    setEditing(false);
    setDraft(null);
    router.refresh();
  }

  function failSave(message: string) {
    setSaving(false);
    setOptimistic(null);
    setError(message);
    setEditing(true);
  }

  return (
    <div className="space-y-3" aria-busy={saving}>
      {editing && props.editable && (
        <div className={saving ? "hidden" : undefined}>
          <FundraiserForm
            {...props}
            {...(draft ?? current)}
            compact
            onCancel={() => {
              setEditing(false);
              setDraft(null);
              setError("");
            }}
            onSaving={beginSave}
            onSaved={finishSave}
            onSaveFailed={failSave}
          />
        </div>
      )}

      {(!editing || saving || !props.editable) && (
        <>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {[
              ["Fundraiser idea", current.idea],
              ["Fundraiser type", methodLabel],
              ["Goal", goalLabel],
              ["Event date", formatDate(current.date)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">
                  {label}
                </dt>
                <dd className="mt-1 font-medium text-foreground">
                  {value || "Not set"}
                </dd>
              </div>
            ))}
          </dl>

          {saving ? (
            <p
              role="status"
              className="flex items-center gap-2 text-xs text-muted-foreground"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving changes...
            </p>
          ) : props.editable && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setDraft(null);
                setError("");
                setEditing(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
