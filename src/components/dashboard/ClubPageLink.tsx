"use client";
import { useTransition } from "react";
import { ExternalLink } from "lucide-react";
import { Button, buttonClasses, useToast } from "@omelora/sunrise";
import { makeClubPage } from "@/app/admin/actions";
import { clubPagePath, clubPageUrl } from "@/lib/fundraise/club-links";
import { CopyButton } from "./CopyButton";

/** A club's public page, or a button to make it. */
export function ClubPageLink({ teamId, page, short = false }: {
  teamId: string;
  page: { slug: string; code: string } | null;
  /** Just the View button, for tables. */
  short?: boolean;
}) {
  const { push } = useToast();
  const [busy, startTransition] = useTransition();

  if (!page?.code) {
    return (
      <Button variant="outline" size="sm" className="whitespace-nowrap" disabled={busy} onClick={() => startTransition(async () => {
        const { ok, message } = await makeClubPage(teamId)
          .catch(() => ({ ok: false, message: "Couldn't make the page. Check your connection and try again." }));
        push(message, ok ? "success" : "error");
      })}>{busy ? "Making…" : "Make page"}</Button>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      {short ? null : <span className="break-all text-sm text-foreground">{clubPageUrl(page.slug).replace("https://", "")}</span>}
      <a className={buttonClasses({ variant: "outline", size: "sm" })} href={clubPagePath(page.slug)} target="_blank" rel="noopener noreferrer">View <ExternalLink className="h-4 w-4" /></a>
      {short ? null : <CopyButton text={clubPageUrl(page.slug)} label="Copy link" />}
    </span>
  );
}
