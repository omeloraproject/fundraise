import Link from "next/link";
import type { ReactNode } from "react";
import {
  Check, CalendarDays, ClipboardList,
  Megaphone, ClipboardCheck, Wallet, Users
} from "lucide-react";
import {
  Button, SectionCard, buttonClasses, textLink, QRCode
} from "@omelora/sunrise";
import type { ClubProgress } from "@/lib/fundraise/next-step";
import type { Requests } from "@/lib/fundraise/requests";
import { SUPPORT_EMAIL } from "@/lib/fundraise/links";
import { saveKickoff } from "./kickoff-actions";
import { YourPage } from "./your-page";
import { InlineFundraiserPlan } from "./fundraiser/InlineFundraiserPlan";

type Props = {
  id: string;
  club: string;
  editable: boolean;
  page: { slug: string; code: string } | null;
  bookingUrl: string;
  requests: Requests;
  progress: ClubProgress;
  registeredDate: string;
  meetingDate: string;
  eventDate: string;
  deadline: string;
  idea: string;
  pending?: boolean;
  embedded?: boolean;
  groupChatUrl?: string;
  officeHoursUrl?: string;
  fundraiserType?: string;
  fundraiserGoal?: string;
  resourcesUrl?: string;
  plan?: {
    method: string;
    goal: number;
    date: string;
    min: string;
    max: string;
  };
};

export function FundraiserTimeline({
  id, club, editable, page, bookingUrl,
  requests, progress: p, registeredDate,
  meetingDate, eventDate, deadline, idea, pending = false, embedded = false,
    groupChatUrl, officeHoursUrl, fundraiserType,
    fundraiserGoal, resourcesUrl, plan
}: Props) {
  const outline = buttonClasses({
    variant: "outline", size: "sm"
  });
  const primary = buttonClasses({ size: "sm" });
  const settled = p.fundsSubmitted ||
    (p.resultsSent && p.toSend <= 0);

  const steps: {
    title: string;
    date?: string;
    done: boolean;
    icon: typeof Check;
    content: ReactNode;
  }[] = [
    {
      title: "Register your club",
      date: registeredDate,
      done: true,
      icon: Users,
      content: (
        <div className="space-y-3">
          <p>Your club is registered for this project!</p>

          <div className="flex items-start gap-3">
            {groupChatUrl && (
              <div className="w-[112px] shrink-0 [&>*]:!m-0">
                <QRCode value={groupChatUrl} size={112} />
              </div>
            )}

            <div className="min-w-0 space-y-2">
              {groupChatUrl && (
                <>
                  <p className="font-medium text-foreground">
                    Join our Instagram group chat
                  </p>
                  <p className="text-sm leading-snug text-muted-foreground">
                    Scan with your phone to connect with other fundraising clubs.
                  </p>
                </>
              )}

              <div className="flex flex-wrap gap-2">
                {groupChatUrl && (
                  <a href={groupChatUrl} target="_blank"
                    rel="noopener noreferrer" className={outline}>
                    Join group chat
                  </a>
                )}
                {officeHoursUrl && (
                  <a href={officeHoursUrl} target="_blank"
                    rel="noopener noreferrer" className={outline}>
                    Office hours
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      title: "Attend your kickoff meeting",
      date: meetingDate,
      done: p.kickoffDone,
      icon: CalendarDays,
      content: (
        <div className="space-y-3">
          <p>{p.kickoffDone
            ? "You've met with our team."
            : p.kickoffBooked
              ? "Meeting booked. Our team will confirm attendance."
              : "It's a quick call with our team to plan your fundraiser. Come with questions!"}</p>
          {(editable || pending) && !p.kickoffDone && (
            <div className="flex flex-wrap items-center gap-2">
              {bookingUrl ? (
                <a href={bookingUrl} target="_blank"
                  rel="noopener noreferrer" className={primary}>
                  Schedule meeting
                </a>
              ) : (
                <a className={textLink}
                  href={"mailto:" + SUPPORT_EMAIL}>
                  Email us to schedule
                </a>
              )}
              {editable && <form action={saveKickoff}>
                <input type="hidden" name="id" value={id} />
                {!p.kickoffBooked && (
                  <input type="hidden" name="scheduled" value="on" />
                )}
                <Button type="submit" variant="outline" size="sm">
                  {p.kickoffBooked ? "Undo booking" : "I booked it"}
                </Button>
              </form>}
            </div>
          )}
        </div>
      )
    },
    {
      title: "Plan your fundraiser",
      date: eventDate,
      done: !!p.eventDate && p.hasIdea,
      icon: ClipboardList,
      content: (
        <div className="space-y-3">
          {plan ? (
            <InlineFundraiserPlan
              id={id}
              editable={(editable || pending) &&
                !settled && !p.resultsSent && !p.cancelled}
              idea={idea}
              method={plan.method}
              goal={plan.goal}
              date={plan.date}
              dateLabel={eventDate}
              min={plan.min}
              max={plan.max}
            />
          ) : (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Fundraiser idea</dt>
              <dd className="mt-1 font-medium text-foreground">
                {idea || "Not set"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Fundraiser type</dt>
              <dd className="mt-1 font-medium text-foreground">
                {fundraiserType || "Not set"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Goal</dt>
              <dd className="mt-1 font-medium text-foreground">
                {fundraiserGoal || "Not set"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Event date</dt>
              <dd className="mt-1 font-medium text-foreground">
                {eventDate || "Not set"}
              </dd>
            </div>
          </dl>
          )}
          {resourcesUrl && (
            <a href={resourcesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={outline}>
              Project materials
            </a>
          )}
          {editable && (
            <div className="flex flex-wrap gap-2">
              {!plan && (
                <Link href="/portal/fundraiser" className={outline}>
                  Edit fundraiser
                </Link>
              )}
              <Link href="/portal/change" className={outline}>
                Something changed?
              </Link>
            </div>
          )}
        </div>
      )
    },
    {
      title: "Host your fundraiser",
      done: p.resultsSent,
      icon: Megaphone,
      content: (
        <div className="space-y-3">
          {pending
            ? <p>Your fundraising page is being prepared.</p>
            : <YourPage id={id} page={page} editable={editable} />}
          {page?.code && (
            <Link href="/portal/poster" className={outline}>
              Make a poster
            </Link>
          )}
        </div>
      )
    },
    {
      title: "Tell us how it went",
      done: p.resultsSent,
      icon: ClipboardCheck,
      content: (
        <div className="space-y-3">
          <p>{p.resultsSent
            ? "Your results have been submitted."
            : "After your event, send us your results and photos. It takes two minutes."}</p>
          {editable && !p.resultsSent && (
            <Link href="/portal/results" className={outline}>
              Submit results
            </Link>
          )}
        </div>
      )
    },
    {
      title: "Send your funds",
      date: deadline ? "Due " + deadline : undefined,
      done: settled,
      icon: Wallet,
      content: (
        <div className="space-y-3">
          <p>{settled
            ? "You're all set. Thank you for fundraising!"
            : "Send in the cash and sales money you collected. Gifts on your page already count."}</p>
          {editable && !settled && (
            <Link href="/portal/funds" className={outline}>
              Send money
            </Link>
          )}
        </div>
      )
    }
  ];

  if (p.cancelled) {
    return (
      <SectionCard>
        <h2 className="font-semibold">Fundraiser cancelled</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          If you already collected money, you can still send it in.
        </p>
        <div className="mt-3">
          <Link href="/portal/funds" className={outline}>Send money</Link>
        </div>
      </SectionCard>
    );
  }

  const current = steps.findIndex(step => !step.done);

  const Container = embedded ? "div" : SectionCard;

  return (
    <Container>
      <h2 className="mb-5 text-base font-semibold">
            {club ? `${club}: Fundraising journey` : "Your fundraising journey"}
          </h2>
      <ol className="space-y-0">
        {steps.map((step, i) => {
          const Icon = step.done ? Check : step.icon;
          const active = i === current;
          return (
            <li key={step.title} className="relative flex gap-4">
              {i < steps.length - 1 && (
                <span aria-hidden className={
                  "absolute left-5 top-10 bottom-0 w-px " +
                  (step.done ? "bg-green-600" : "bg-border")
                } />
              )}
              <span className={
                "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border " +
                (step.done
                  ? "border-green-600 bg-green-600 text-white"
                  : active
                    ? "border-primary bg-background text-primary"
                    : "border-border bg-background text-muted-foreground")
              }>
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1 pb-6">
                {step.date && (
                  <p className="mb-1 text-xs text-muted-foreground">
                    {step.date}
                  </p>
                )}
                <h3 className="font-semibold text-foreground">
                  {step.title}
                  <span className="sr-only">
                    {step.done ? ", completed" : active ? ", current milestone" : ", incomplete"}
                  </span>
                </h3>
                <div className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.content}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      {(requests.help || requests.cancel) && (
        <p className="border-t border-border pt-4 text-sm text-muted-foreground">
          Your request is awaiting our team's response.{" "}
          <Link href="/portal/change" className={textLink}>
            View request
          </Link>
        </p>
      )}
    </Container>
  );
}
