"use client";
import { useState } from "react";
import { Button, Input } from "@omelora/sunrise";

/** The box for the 6-digit code we emailed. Goes ahead by itself once all six are typed. */
export function CodeForm({ email, next, code: filled = "" }: { email: string; next: string; code?: string }) {
  const [code, setCode] = useState(filled);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function check(value: string) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/code", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, code: value, next }) });
      const answer = await res.json() as { path?: string; error?: string };
      if (answer.path) return window.location.assign(answer.path);
      setError(answer.error ?? "We couldn't check your code. Try again in a minute.");
    } catch {
      setError("We couldn't check your code. Check your internet and try again.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={e => { e.preventDefault(); void check(code); }} className="flex flex-col gap-5">
      <p className="text-center text-sm leading-relaxed text-muted-foreground">We emailed a 6-digit code to <span className="font-medium text-foreground">{email}</span>. Don&apos;t see it? Check your spam.</p>
      <Input
        label="Code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus required
        className="text-center text-2xl font-semibold tracking-[0.3em]"
        value={code}
        onChange={e => {
          const value = e.target.value.replace(/\D/g, "").slice(0, 6);
          setCode(value);
          setError("");
          if (value.length === 6 && value !== code && !busy) void check(value);
        }}
      />
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="submit" size="lg" className="w-full" disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Continue"}</Button>
    </form>
  );
}
