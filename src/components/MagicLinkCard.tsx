"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { signIn } from "next-auth/react";
import { AuthCard, Button, Input } from "@omelora/sunrise";

/** Email sign-in card. Same steps and wording as Bridge's sign-in page. */
export function MagicLinkCard({ title, callbackUrl, footer, hint, initialError = null }: {
  title: string;
  /** Where the link in the email takes them. */
  callbackUrl: string;
  footer?: ReactNode;
  hint?: string;
  initialError?: string | null;
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);

  async function handleContinue(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;

    setStatus("loading");
    setErrorMessage(null);
    try {
      const result = await signIn("email", { email: trimmed, redirect: false, redirectTo: callbackUrl });
      if (result?.error) throw new Error(result.error);
      setStatus("sent");
    } catch {
      setStatus("idle");
      setErrorMessage("Something went wrong sending the link. Try again.");
    }
  }

  return (
    <AuthCard title={status === "sent" ? "Check your email" : title} footer={footer}>
      {status === "sent" ? (
        <div className="flex flex-col gap-5 text-center">
          <p className="text-sm leading-relaxed text-muted-foreground">
            We sent a magic link to{" "}
            <span className="font-medium text-foreground">{email.trim()}</span>
            . Open it on this device to finish signing in.
          </p>
          <Button variant="outline" size="lg" className="w-full" onClick={() => setStatus("idle")}>
            Use a different email
          </Button>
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
            {status === "loading" ? "Sending link…" : "Continue"}
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
