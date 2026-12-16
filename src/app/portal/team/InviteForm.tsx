"use client";
import { useState } from "react";
import { Button, Input, Notice } from "@omelora/sunrise";
import { inviteCaptain } from "../invite/actions";
import { CopyLink } from "../invite/copy-link";

export function InviteForm({ teamId }: { teamId: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Awaited<ReturnType<typeof inviteCaptain>> | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setResult(null);
    const answer = await inviteCaptain(data).catch(() => ({ ok: false, message: "Couldn't make the link. Check your connection and try again." }));
    if (answer.ok) form.reset();
    setResult(answer);
    setBusy(false);
  }

  return (
    <div className="mt-6 border-t border-border pt-5">
      <h3 className="text-base font-semibold text-foreground">Invite another leader</h3>
      <p className="mt-1 text-sm text-muted-foreground">You&apos;ll get a link to text them. Only the email you enter can use it.</p>
      <form onSubmit={submit} className="mt-5">
        <input type="hidden" name="team" value={teamId} />
        <fieldset disabled={busy} className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="Their name" id={"name-" + teamId} name="name" required maxLength={120} />
            <Input label="Their email" id={"email-" + teamId} name="email" type="email" required />
          </div>
          {result && !result.ok ? <p role="alert" className="text-sm text-destructive">{result.message}</p> : null}
          <div><Button type="submit">{busy ? "Making the link…" : "Get invite link"}</Button></div>
        </fieldset>
      </form>
      {result?.path ? <div className="mt-5 space-y-3"><Notice tone="success">{result.message}</Notice><CopyLink path={result.path} /></div> : null}
    </div>
  );
}
