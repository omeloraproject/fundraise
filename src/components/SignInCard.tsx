"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { signIn } from "next-auth/react";
import { Button, Input } from "@omelora/sunrise";
import { FundraiseAuthCard } from "@/components/signup/FundraiseAuthCard";
import { CodeForm } from "@/components/CodeForm";

/** Sign in with a code we email. */
export function SignInCard({ title, callbackUrl, footer, hint, initialError = null }: {
  title: string;
  /** Where they go once they're in. */
  callbackUrl: string;
  footer?: ReactNode;
  hint?: string;
  initialError?: string | null;
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent">("idle");
  const [resent, setResent] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);

  async function send(wasSent: boolean) {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;
    if (!wasSent) setStatus("loading");
    setErrorMessage(null);
    try {
      const result = await signIn("email", { email: trimmed, redirect: false, redirectTo: callbackUrl });
      if (result?.error === "AccessDenied") {
        setStatus(wasSent ? "sent" : "idle");
        return setErrorMessage("We already sent you a few codes. Check your email, or try again in an hour.");
      }
      if (result?.error) throw new Error(result.error);
      setStatus("sent");
      if (wasSent) setResent(true);
    } catch {
      setStatus(wasSent ? "sent" : "idle");
      setErrorMessage("Something went wrong sending your code. Try again.");
    }
  }

  function handleContinue(e: React.FormEvent) {
    e.preventDefault();
    void send(false);
  }

  return (
    <FundraiseAuthCard title={status === "sent" ? "Enter your code" : title} footer={footer}>
      {status === "sent" ? (
        <div className="flex flex-col gap-3">
          <CodeForm email={email.trim()} next={callbackUrl} />
          {errorMessage ? <p className="text-sm text-destructive" role="alert">{errorMessage}</p> : null}
          <div className="flex flex-col items-center gap-1 text-sm text-muted-foreground">
            {resent ? <span>Sent. Use the newest code.</span> : <button type="button" className="underline underline-offset-2 hover:text-foreground" onClick={() => void send(true)}>Send a new code</button>}
            <button type="button" className="underline underline-offset-2 hover:text-foreground" onClick={() => { setStatus("idle"); setResent(false); setErrorMessage(null); }}>Use a different email</button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleContinue} className="flex flex-col gap-5">
          <Input
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            hint={hint}
            required
          />
          {errorMessage ? <p className="text-sm text-destructive" role="alert">{errorMessage}</p> : null}
          <Button type="submit" size="lg" className="w-full shadow-sm" disabled={status === "loading" || !email.trim()}>
            {status === "loading" ? "Sending your code…" : "Continue"}
          </Button>
        </form>
      )}
    </FundraiseAuthCard>
  );
}
