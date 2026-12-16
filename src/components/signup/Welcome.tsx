import Link from "next/link";
import { CalendarHeart, ClipboardList, HandHeart, MessageCircle, Printer, Video } from "lucide-react";
import { SectionCard, SectionTitle, buttonClasses, textLink } from "@omelora/sunrise";
import { AlreadyIn } from "./AlreadyIn";
import { SiteHeader } from "@/components/SiteHeader";
import { ReadMore } from "@/components/projects/ReadMore";
import { SUPPORT_EMAIL } from "@/lib/phase2/links";
import type { SignUpProject } from "@/lib/phase2/signup-data";

/** What a club sees before it signs up: the project, how it works, and what it gets. */
export function Welcome({ project, club = "", alreadyIn = false, href }: {
  project: SignUpProject;
  /** The club's name, when they came from their own link. */
  club?: string;
  /** Their club already signed up. */
  alreadyIn?: boolean;
  /** Where the questions start. */
  href: string;
}) {
  const steps = [
    {
      icon: ClipboardList, title: "Sign up your club",
      text: "Answer a few quick questions about your club and your idea. It takes about two minutes, and only one leader has to do it.",
    },
    {
      icon: Video, title: "Plan it with us",
      text: "Book a short call with our team. We'll help you choose an idea, pick a date and work out the details. Come with questions!",
    },
    {
      icon: CalendarHeart, title: "Hold your event",
      text: `Run your fundraiser${project.dates ? ` any time from ${project.dates}` : ""}. Afterward, send in what you raised and tell us how it went.`,
    },
  ];
  const extras = [
    { icon: HandHeart, title: "A page for your club", text: "Share one link with friends and family. Every gift on it counts for your club." },
    { icon: Printer, title: "A poster to print", text: "Add your event's details and hang it up at school." },
    { icon: MessageCircle, title: "People to ask", text: "Join our group chat with other clubs, or come to office hours on Saturdays." },
  ];
  const questions = [
    ["What if we don't have an idea yet?", "That's okay. Sign up now and we'll think of one together on your call. Movie nights, bake sales and talent shows are all great places to start."],
    ["Who should sign up?", "Any club leader. After you're in, you can invite the others. A club can have up to five captains."],
    ["How much do we have to raise?", `There's no minimum, and every bit helps.${project.share ? ` If all ${project.clubs} clubs raise about $${project.share.toLocaleString("en-US")}, we reach our ${project.goal} goal together.` : ""}`],
    ["How do we send in the money?", "Friends and family can give right on your club's page. If you collect cash, your club pays the total there with its club card, or your advisor can do it online. You can also mail us a check."],
  ];
  const start = <Link href={href} className={buttonClasses({ size: "lg", className: "w-full sm:w-auto" })}>Sign up {club ? "our" : "your"} club</Link>;

  return (
    <div className="min-h-screen bg-sunrise-50">
      <SiteHeader signIn />
      <main className="mx-auto max-w-5xl space-y-10 px-4 py-6 sm:px-6 sm:py-10">
        <section className="grid items-center gap-6 lg:grid-cols-2 lg:gap-10">
          <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-muted lg:order-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/project-photo/${project.id}`} alt="" className="h-full w-full object-cover" />
          </div>
          <div>
            <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {club ? `Hi, ${club}! Let's fundraise together.` : "Let's get your club fundraising!"}
            </h1>
            {project.summary ? <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{project.summary}</p> : null}
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground"><a className={textLink} href="https://omelora.org">Omelora</a> is a youth-led nonprofit. We help learning centers get what their students need.</p>
            {alreadyIn ? <div className="mt-6"><AlreadyIn club={club} /></div> : project.open ? (
              <div className="mt-6">
                {start}
                <p className="mt-3 text-sm text-muted-foreground">It takes about two minutes. You don&apos;t need to have everything figured out yet.</p>
              </div>
            ) : (
              <p className="mt-6 rounded-lg border border-border bg-background p-4 text-sm leading-relaxed text-foreground">
                Sign-ups aren&apos;t open yet. {club ? "Keep this link and come back soon." : "Come back soon."} Questions? Email <a className={textLink} href={"mailto:" + SUPPORT_EMAIL}>{SUPPORT_EMAIL}</a>.
              </p>
            )}
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground">Here&apos;s how it works</h2>
          <ol className="mt-4 grid gap-4 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="rounded-xl border border-border bg-background p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground"><Icon className="h-5 w-5" aria-hidden /></div>
                <h3 className="mt-4 text-base font-semibold text-foreground">{i + 1}. {title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="grid items-start gap-4 lg:grid-cols-2">
          {project.story ? (
            <SectionCard>
              <SectionTitle>Where your money goes</SectionTitle>
              <p className="mb-3 mt-3 text-sm font-medium text-foreground">{project.name}</p>
              <ReadMore text={project.story} />
            </SectionCard>
          ) : null}
          <SectionCard>
            <SectionTitle>What your club gets</SectionTitle>
            <ul className="mt-4 space-y-5">
              {extras.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-start gap-3">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>

        <section>
          <h2 className="text-xl font-semibold text-foreground">Good questions</h2>
          <dl className="mt-4 grid gap-x-10 gap-y-6 md:grid-cols-2">
            {questions.map(([question, answer]) => (
              <div key={question}>
                <dt className="text-base font-semibold text-foreground">{question}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{answer}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-sm text-muted-foreground">Want to ask something else? Email <a className={textLink} href={"mailto:" + SUPPORT_EMAIL}>{SUPPORT_EMAIL}</a>.</p>
        </section>

        {project.open && !alreadyIn ? (
          <section className="rounded-2xl border border-border bg-background px-5 py-8 text-center">
            <h2 className="text-balance text-2xl font-semibold text-foreground">Ready? We&apos;d love to have you.</h2>
            <div className="mt-5">{start}</div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
