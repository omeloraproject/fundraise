import Link from "next/link";
import { buttonClasses, textLink, QRCode } from "@omelora/sunrise";
import { Finished } from "@/components/signup/Finished";
import { OFFICE_HOURS_URL, SUPPORT_EMAIL } from "@/lib/fundraise/links";
import { confirmationProject } from "@/lib/fundraise/confirmation-project";

/** After a sign-up that we have to check first. */
export default async function Thanks({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const { project: id } = await searchParams;
  const project = await confirmationProject(id);
  return (
    <Finished
      waiting
      title="Registration received!"
      text={`We received your club's registration for ${project.name}. We'll email you once your registration is approved.`}
      next={[
        { title: "Watch your email", text: <>We&apos;ll email you when you&apos;re in. Did someone else in your club sign up first? Ask them for an invite, it&apos;s faster. Questions? Email <a className={textLink} href={"mailto:" + SUPPORT_EMAIL}>{SUPPORT_EMAIL}</a>.</> },
        { title: "Plan it with us", text: "Once you're in, you can book a short call, and we'll help with your idea and your date." },
        { title: "Say hi while you wait", text: <>Come to <a className={textLink} href={OFFICE_HOURS_URL} target="_blank" rel="noopener noreferrer">office hours</a> on Saturdays, 8 to 9 p.m. Eastern.</> },
      ]}
    >
      <Link href="/dashboard" className={buttonClasses({ size: "lg" })}>View your registration</Link>
      {project.chatUrl ? (
        <section className="mt-1 flex flex-col items-center gap-3 border-t border-border pt-4 text-center">
          <h2 className="flex items-center justify-center gap-2 text-sm font-semibold text-foreground">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5 shrink-0 text-[#E1306C]"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
            Join our Instagram group chat
          </h2>
          <QRCode
            value={project.chatUrl}
            size={120}
            label="Scan to join the project group chat"
          />
          <p className="text-sm text-muted-foreground">
            Scan with your phone to connect with other fundraising clubs.
          </p>
          <a
            className={buttonClasses({ size: "lg", variant: "outline", className: "w-full" })}
            href={project.chatUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open in Instagram
          </a>
        </section>
      ) : null}
    </Finished>
  );
}
