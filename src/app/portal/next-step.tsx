import Link from "next/link";
import { Check } from "lucide-react";
import { Button, SectionCard, SectionLabel, buttonClasses, textLink } from "@omelora/sunrise";
import { clubPagePath, clubPageUrl } from "@/lib/fundraise/club-links";
import { formatUsd as money } from "@/lib/format";
import { SUPPORT_EMAIL } from "@/lib/fundraise/links";
import { checklist, nextStep, type ClubProgress } from "@/lib/fundraise/next-step";
import type { Requests } from "@/lib/fundraise/requests";
import { saveKickoff } from "./kickoff-actions";
import { CopyLink } from "./invite/copy-link";
import { PickDate } from "./pick-date";
import { PickIdea } from "./pick-idea";
import { makePage } from "./fundraiser/page-action";

const WORDS = {
  "book-kickoff": ["Book your kickoff call", "It's a quick call with our team to plan your fundraiser. Come with questions!"],
  "pick-date": ["Pick your date", "When will you fundraise? Choose a date now. You can change it later."],
  "make-page": ["Make your club's page", "It's where friends and family can give, and where you'll send what you collect."],
  share: ["Share your page", "Send it to family, friends and teachers. Every gift on it counts for your club. Adding your idea first helps people see what they're giving to."],
  results: ["Tell us how it went", "It takes two minutes. How much did you make, and who came?"],
  "all-set": ["You're all set", "Thanks for telling us how it went. You have nothing left to send, so we'll take it from here."],
  "send-funds": ["Send in what you raised", "Nice work! We'll show you how to send in the money you collected."],
  cancelled: ["Your fundraiser is cancelled", "Thanks for letting us know. If you already collected money, you can still send it in."],
  done: ["You did it!", "We have your funds. Thank you for fundraising with us!"],
} as const;

/** The top of the portal: the one thing to do now, and how far along the club is. */
export function NextStep({ id, club, editable, page, bookingUrl, requests, dates, progress }: {
  id: string;
  /** The club's name, for someone who has more than one. */
  club: string;
  editable: boolean;
  page: { slug: string; code: string } | null;
  /** The project's Booking URL in Airtable. */
  bookingUrl: string;
  requests: Requests;
  /** The days an event can be on. */
  dates: { min: string; max: string };
  progress: ClubProgress;
}) {
  const step = nextStep(progress);
  const [title, description] = WORDS[step];
  const primary = buttonClasses({ size: "lg" });

  return (
    <SectionCard>
      <SectionLabel>{[club, step === "cancelled" ? "Cancelled" : step === "done" || step === "all-set" ? "All done" : "Do this next"].filter(Boolean).join(" · ")}</SectionLabel>
      <h2 className="mt-2 text-2xl font-semibold text-foreground">{title}</h2>
      <p className="mt-2 text-base leading-relaxed text-muted-foreground">{description}</p>

      <div className="mt-5">
        {step === "book-kickoff" ? (
          <div className="flex flex-wrap items-center gap-3">
            {bookingUrl
              ? <a className={primary} href={bookingUrl} target="_blank" rel="noopener noreferrer">Pick a time</a>
              : <p className="text-sm text-muted-foreground">To set a time, email <a className={textLink} href={"mailto:" + SUPPORT_EMAIL}>{SUPPORT_EMAIL}</a>.</p>}
            {editable ? <KickoffBooked id={id} booked label="I booked it" /> : null}
          </div>
        ) : null}
        {step === "pick-date" && editable ? <PickDate id={id} min={dates.min} max={dates.max} /> : null}
        {step === "make-page" && editable ? (
          <form action={makePage}><input type="hidden" name="id" value={id} /><Button type="submit" size="lg">Make our page</Button></form>
        ) : null}
        {step === "share" && page ? (
          <div className="space-y-4">
            {editable && !progress.hasIdea ? <PickIdea id={id} optional /> : null}
            <CopyLink label="Your club's page" url={clubPageUrl(page.slug)} />
            <a className={buttonClasses({ variant: "outline", size: "sm" })} href={clubPagePath(page.slug)} target="_blank" rel="noopener noreferrer">View your page</a>
          </div>
        ) : null}
        {step === "results" ? (
          <div className="flex flex-wrap items-center gap-3">
            <Link className={primary} href="/portal/results">Tell us</Link>
            {editable ? <Link className={buttonClasses({ variant: "outline", size: "lg" })} href="/portal/change">It didn&apos;t happen</Link> : null}
          </div>
        ) : null}
        {step === "cancelled" ? (
          <div className="space-y-4">
            <Link className={buttonClasses({ variant: "outline" })} href="/portal/funds">Send in money</Link>
            <p className="text-sm text-muted-foreground">Want to start again? Email <a className={textLink} href={"mailto:" + SUPPORT_EMAIL}>{SUPPORT_EMAIL}</a>.</p>
          </div>
        ) : null}
        {step === "send-funds" ? <Link className={primary} href="/portal/funds">Send in {money(progress.toSend)}</Link> : null}
      </div>

      {requests.help || requests.cancel ? (
        <p className="mt-5 text-sm text-muted-foreground">
          {requests.cancel ? "You asked to cancel. We'll be in touch before anything closes. " : "You asked for help. We'll be in touch soon. "}
          <Link className={textLink} href="/portal/change">See what you sent</Link>
        </p>
      ) : null}

      {step === "cancelled" ? null : <ol className="mt-6 grid gap-x-6 gap-y-2.5 border-t border-border pt-5 sm:grid-cols-2">
        {checklist(progress).map(item => (
          <li key={item.label} className={"flex items-center gap-2.5 text-sm " + (item.done ? "text-muted-foreground" : "text-foreground")}>
            <span className={"flex h-5 w-5 shrink-0 items-center justify-center rounded-full " + (item.done ? "bg-green-600 text-white" : "border border-input")}>
              {item.done ? <Check className="h-3 w-3" strokeWidth={3} aria-hidden /> : null}
            </span>
            <span>{item.label}<span className="sr-only">{item.done ? ", done" : ", not done yet"}</span></span>
          </li>
        ))}
      </ol>}
      {editable && progress.kickoffBooked && !progress.kickoffDone ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          Didn&apos;t book your kickoff after all? <KickoffBooked id={id} booked={false} label="Undo" />
        </div>
      ) : null}
    </SectionCard>
  );
}

function KickoffBooked({ id, booked, label }: { id: string; booked: boolean; label: string }) {
  return (
    <form action={saveKickoff}>
      <input type="hidden" name="id" value={id} />
      {booked ? <input type="hidden" name="scheduled" value="on" /> : null}
      <Button type="submit" variant={booked ? "outline" : "ghost"} size={booked ? "lg" : "sm"}>{label}</Button>
    </form>
  );
}
