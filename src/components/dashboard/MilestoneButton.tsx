"use client";
import { startTransition, useOptimistic } from "react";
import { Check } from "lucide-react";
import { Button, useToast } from "@omelora/sunrise";
import { setMilestone, type Milestone } from "@/app/admin/actions";

/** Marks a kickoff call or funds as done. Shows "Done" with Undo after. */
export function MilestoneButton({ teamId, milestone, label, date }: {
  teamId: string;
  milestone: Milestone;
  /** The button's words, such as "Mark completed". */
  label: string;
  /** When it was done, or empty. Already written out, like "Jan 9, 2027". */
  date: string;
}) {
  const { push } = useToast();
  const [done, setDone] = useOptimistic(!!date);

  function set(value: boolean) {
    startTransition(async () => {
      setDone(value);
      try {
        await setMilestone(teamId, milestone, value);
      } catch {
        push("Couldn't save that. Try again.", "error");
      }
    });
  }

  if (!done) return <Button variant="outline" size="sm" className="whitespace-nowrap" onClick={() => set(true)}>{label}</Button>;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-foreground">
      <Check aria-hidden="true" className="h-4 w-4 text-green-600" /> {date || "Today"}
      <button type="button" className="text-sm text-muted-foreground hover:underline" onClick={() => set(false)}>Undo</button>
    </span>
  );
}
