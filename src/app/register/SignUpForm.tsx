"use client";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Textarea, textLink } from "@omelora/sunrise";
import { SiteHeader } from "@/components/SiteHeader";
import { formatUsd, longDate, parseDollars } from "@/lib/format";
import { SUPPORT_EMAIL } from "@/lib/fundraise/links";
import { METHOD_LABELS, methodLabel } from "@/lib/fundraise/methods";

type Club = { id: string; name: string; location: string;
  /** It already signed up and has a captain. */
  taken: boolean };
type Question = "club" | "name" | "idea" | "method" | "goal" | "date" | "check";

const IDEAS = ["Movie night", "Bake sale", "Talent show", "Car wash", "Dance", "We're not sure yet"];
const METHOD_HINTS: Record<string, string> = {
  donation: "People give on your club's page",
  "ticketed-event": "People buy a ticket to come, like a movie night",
  "product-sale": "You sell something, like baked goods or shirts",
  offline: "You collect cash at school or around town",
  hybrid: "A little of everything, or you're not sure yet",
};

/** Sign-up, one question at a time. */
export function SignUpForm({ clubs, club, code, email, projectId, share, dates, datesText, submit }: {
  clubs: Club[];
  /** Set when they came from their club's link, so there's no club to pick. */
  club: string;
  /** The code in their club's link, or empty. */
  code: string;
  email: string;
  projectId: string;
  /** What each club would raise to reach the project's goal together, or 0. */
  share: number;
  dates: { min: string; max: string };
  datesText: string;
  submit: (form: FormData) => Promise<string>;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState({ teamId: "", clubName: "", clubLocation: "", name: "", idea: "", method: "", goal: "", eventDate: "" });
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Changing an answer from the last page goes right back to it.
  const [fixing, setFixing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const questions: Question[] = [...(club ? [] : ["club" as const]), "name", "idea", "method", "goal", "date", "check"];
  const question = questions[step];
  const last = questions.length - 1;
  const a = answers;
  const set = (change: Partial<typeof answers>) => { const next = { ...answers, ...change }; setAnswers(next); keep(next, step); setError(""); };
  const clubName = club || (a.teamId === "new" ? a.clubName.trim() : clubs.find(c => c.id === a.teamId)?.name ?? "");

  // Keep what they typed if the page reloads. It stays in this tab only.
  const draft = "signup:" + code;
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(draft) ?? "null");
        if (!saved) return;
        setAnswers(now => Object.fromEntries(Object.entries(now).map(([key, value]) =>
          [key, typeof saved.answers?.[key] === "string" ? saved.answers[key] : value])) as typeof now);
        if (Number.isInteger(saved.step) && saved.step >= 0 && saved.step <= last) setStep(saved.step);
      } catch { /* Start from the beginning. */ }
    });
  }, [draft, last]);
  function keep(next: typeof answers, at: number) {
    try { sessionStorage.setItem(draft, JSON.stringify({ answers: next, step: at })); } catch { /* It just won't be kept. */ }
  }

  // Put the keyboard and screen readers at the top of each new question.
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus();
    window.scrollTo(0, 0);
  }, [step]);

  function go(to: number, fix = false) {
    moved.current = true;
    setError("");
    setFixing(fix);
    setStep(to);
    keep(answers, to);
  }

  /** What's wrong with the answer on screen, or nothing. */
  function problem(): string {
    if (question === "club") {
      if (!a.teamId) return "Pick your club, or choose \"I don't see my club.\"";
      if (clubs.find(c => c.id === a.teamId)?.taken) return "That club is already in. Ask its captain to send you an invite from their My Team page.";
      if (a.teamId === "new" && (!a.clubName.trim() || !a.clubLocation.trim())) return "Tell us your club's name and where it is.";
    }
    if (question === "name" && !a.name.trim()) return "Tell us your name.";
    if (question === "idea" && !a.idea.trim()) return "Tap an idea or write your own. It's okay if you're not sure yet.";
    if (question === "method" && !a.method) return "Pick one. You can change it later.";
    if (question === "goal" && a.goal.trim() && parseDollars(a.goal) === null) return "Enter your goal as a number, like 200.";
    if (question === "date" && a.eventDate && (a.eventDate < dates.min || (dates.max && a.eventDate > dates.max))) {
      return `Pick a date from ${longDate(dates.min)}${dates.max ? ` to ${longDate(dates.max)}` : " on"}.`;
    }
    return "";
  }

  async function next(e: React.FormEvent) {
    e.preventDefault();
    const wrong = problem();
    if (wrong) return setError(wrong);
    if (question !== "check") return go(fixing ? last : step + 1);

    setBusy(true);
    setError("");
    const form = new FormData();
    for (const [key, value] of Object.entries(a)) form.set(key, value.trim());
    form.set("goal", String(parseDollars(a.goal) ?? ""));
    const to = await submit(form).catch(() => "");
    if (to) {
      try { sessionStorage.removeItem(draft); } catch { /* Nothing was kept. */ }
      return router.push(to);
    }
    setBusy(false);
    setError("We couldn't send that. Your answers are still here, so try again in a minute.");
  }

  const [title, hint, field] = ((): [string, ReactNode, ReactNode] => {
    switch (question) {
      case "club": return ["Which club are you in?", "Type your school's name. We may already have you.", <ClubPicker key="club" clubs={clubs} answers={a} set={set} />];
      case "name": return [club ? `Hi, ${club}! What's your name?` : "What's your name?",
        <>You&apos;re signing up as {email}. You can invite your other leaders after this.</>,
        <Input key="name" label="Your full name" name="name" autoComplete="name" maxLength={120} value={a.name} onChange={e => set({ name: e.target.value })} />];
      case "idea": return ["What do you want to do?", "Tap one to start, then add anything you want. You can change it later.", (
        <div key="idea" className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {IDEAS.map(idea => (
              <button key={idea} type="button" aria-pressed={a.idea === idea} onClick={() => set({ idea })}
                className={"rounded-full border px-4 py-2 text-sm font-medium text-foreground " + (a.idea === idea ? "border-primary bg-primary-soft" : "border-input bg-background hover:bg-muted")}>{idea}</button>
            ))}
          </div>
          <Textarea label="Your idea" name="idea" rows={3} maxLength={2000} value={a.idea} onChange={e => set({ idea: e.target.value })} />
        </div>
      )];
      case "method": return ["How will you raise money?", "Pick the closest one. We can figure out the details on your call.", (
        <fieldset key="method" className="space-y-3">
          <legend className="sr-only">How you&apos;ll raise money</legend>
          {Object.keys(METHOD_LABELS).map(method => (
            <Choice key={method} name="method" checked={a.method === method} onPick={() => set({ method })} title={methodLabel(method)} hint={METHOD_HINTS[method]} />
          ))}
        </fieldset>
      )];
      case "goal": return ["How much do you want to raise?",
        share ? `If every club raises about ${formatUsd(share)}, we reach our goal together. Any amount helps.` : "Any amount helps, and you can change it later.", (
        <div key="goal" className="space-y-4">
          {share ? (
            <div className="flex flex-wrap gap-2">
              {[share / 2, share, share * 2].map(n => Math.round(n)).map(n => (
                <button key={n} type="button" aria-pressed={a.goal === String(n)} onClick={() => set({ goal: String(n) })}
                  className={"rounded-full border px-4 py-2 text-sm font-medium text-foreground " + (a.goal === String(n) ? "border-primary bg-primary-soft" : "border-input bg-background hover:bg-muted")}>{formatUsd(n)}</button>
              ))}
            </div>
          ) : null}
          <Input label="Your goal in dollars (optional)" name="goal" inputMode="decimal" placeholder="200" value={a.goal} onChange={e => set({ goal: e.target.value })} />
        </div>
      )];
      case "date": return ["When do you want to do it?", `${datesText ? `Any day from ${datesText} works. ` : ""}Skip this if you don't know yet.`,
        <Input key="date" label="Event date (optional)" name="eventDate" type="date" min={dates.min || undefined} max={dates.max || undefined} value={a.eventDate} onChange={e => set({ eventDate: e.target.value })} />];
      case "check": {
        const rows: [Question, string, string][] = [
          ["club", "Club", clubName], ["name", "Your name", a.name], ["idea", "Your idea", a.idea], ["method", "How you'll raise money", methodLabel(a.method)],
          ["goal", "Goal", parseDollars(a.goal) ? formatUsd(parseDollars(a.goal) ?? 0) : "Not set yet"], ["date", "Event date", longDate(a.eventDate) || "Not set yet"],
        ];
        return ["Does this look right?", "Your club gets in as soon as you send this.", (
          <dl key="check" className="divide-y divide-border rounded-xl border border-border bg-background">
            {rows.map(([key, label, value]) => (
              <div key={key} className="flex items-start justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm font-medium text-foreground">{value}</dd>
                </div>
                {questions.includes(key) ? <button type="button" className={"shrink-0 text-sm " + textLink} onClick={() => go(questions.indexOf(key), true)}>Change<span className="sr-only"> {label.toLowerCase()}</span></button> : null}
              </div>
            ))}
          </dl>
        )];
      }
    }
  })();
  const skip = (question === "goal" && !a.goal.trim()) || (question === "date" && !a.eventDate);

  return (
    <div className="flex min-h-screen flex-col bg-sunrise-50">
      <SiteHeader />
      <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_40%]">
        <main className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6 lg:py-14">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{question === "check" ? "Last step" : `Question ${step + 1} of ${last}`}</span>
          </div>
          <div role="progressbar" aria-label="Sign-up progress" aria-valuemin={0} aria-valuemax={last} aria-valuenow={step} className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${Math.max(4, step / last * 100)}%` }} />
          </div>

          <form onSubmit={next} noValidate className="mt-8">
            <h1 ref={heading} tabIndex={-1} className="text-balance text-2xl font-semibold tracking-tight text-foreground outline-none sm:text-3xl">{title}</h1>
            <p className="mt-2 break-words text-base leading-relaxed text-muted-foreground">{hint}</p>
            <fieldset disabled={busy} className="mt-6">{field}</fieldset>
            {error ? <p role="alert" className="mt-4 text-sm text-destructive">{error}</p> : null}
            <div className="mt-8 flex items-center gap-3">
              {step > 0 ? <Button type="button" size="lg" variant="outline" disabled={busy} onClick={() => go(fixing ? last : step - 1)}>Back</Button> : null}
              <Button type="submit" size="lg" disabled={busy}>
                {busy ? "Signing you up…" : question === "check" ? "Sign up our club" : fixing ? "Done" : skip ? "Skip for now" : "Next"}
              </Button>
            </div>
          </form>
          <p className="mt-10 text-sm text-muted-foreground">Stuck? Email <a href={"mailto:" + SUPPORT_EMAIL} className={textLink}>{SUPPORT_EMAIL}</a>.</p>
        </main>
        <div className="hidden bg-muted lg:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/project-photo/${projectId}`} alt="" className="sticky top-0 h-screen w-full object-cover" />
        </div>
      </div>
    </div>
  );
}

function Choice({ name, checked, onPick, title, hint }: { name: string; checked: boolean; onPick: () => void; title: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-input bg-background p-4 hover:bg-muted has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
      <input type="radio" name={name} checked={checked} onChange={onPick} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-foreground">{title}</span>
        {hint ? <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span> : null}
      </span>
    </label>
  );
}

function ClubPicker({ clubs, answers, set }: {
  clubs: Club[];
  answers: { teamId: string; clubName: string; clubLocation: string };
  set: (change: { teamId?: string; clubName?: string; clubLocation?: string }) => void;
}) {
  const picked = clubs.find(c => c.id === answers.teamId);
  const [query, setQuery] = useState(picked?.name ?? "");
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const searching = words.join("").length >= 2;
  const text = (c: Club) => `${c.name} ${c.location}`.toLowerCase();
  // Whole words first, so "PS 12" comes before "PS 112".
  const whole = (c: Club) => { const own = text(c).split(/[^\p{L}\p{N}]+/u); return words.filter(word => own.includes(word)).length; };
  const matches = searching ? clubs.filter(c => words.every(word => text(c).includes(word))).sort((x, y) => whole(y) - whole(x)) : [];
  // Keep the club they picked on screen while there are more matches than fit.
  const shown = [...matches.filter(c => c.id === picked?.id), ...matches.filter(c => c.id !== picked?.id)].slice(0, 6);

  return (
    <div className="space-y-4">
      <Input label="Your school or club" name="search" type="search" autoComplete="off" placeholder="Lincoln High School" value={query}
        onChange={e => { setQuery(e.target.value); if (picked) set({ teamId: "" }); }} />
      <fieldset className="space-y-3">
        <legend className="sr-only">Pick your club</legend>
        {shown.map(c => <Choice key={c.id} name="club" checked={answers.teamId === c.id} onPick={() => set({ teamId: c.id })} title={c.name} hint={c.taken ? "Already signed up. Ask your captain for an invite" : c.location} />)}
        {matches.length > shown.length ? <p className="text-sm text-muted-foreground">Keep typing to see fewer clubs.</p> : null}
        {searching && !matches.length ? <p className="text-sm text-muted-foreground">We don&apos;t have a club by that name yet. Add yours below.</p> : null}
        {searching || answers.teamId === "new" ? <Choice name="club" checked={answers.teamId === "new"} onPick={() => set({ teamId: "new", clubName: answers.clubName || query.trim() })} title="I don't see my club" hint="Tell us about it and we'll add it" /> : null}
      </fieldset>
      {answers.teamId === "new" ? (
        <div className="space-y-4">
          <Input label="School and club name" name="clubName" maxLength={200} placeholder="Lincoln High School Key Club" value={answers.clubName} onChange={e => set({ clubName: e.target.value })} />
          <Input label="City and state" name="clubLocation" maxLength={200} placeholder="Queens, NY" value={answers.clubLocation} onChange={e => set({ clubLocation: e.target.value })} />
        </div>
      ) : null}
    </div>
  );
}
