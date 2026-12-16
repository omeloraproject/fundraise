import Link from "next/link";
import { buttonClasses, textLink } from "@omelora/sunrise";
import { Finished } from "@/components/signup/Finished";
import { OFFICE_HOURS_URL, SUPPORT_EMAIL } from "@/lib/phase2/links";
import { signUpProject } from "@/lib/phase2/signup-data";

/** After a sign-up that we have to check first. */
export default async function Thanks() {
  const project = await signUpProject();
  return (
    <Finished
      waiting
      title="We got it!"
      text="We need to check one thing before your club gets in. This happens when a club already has a captain, or has the same name as another one."
      next={[
        { title: "Watch your email", text: <>We&apos;ll email you when you&apos;re in. Did someone else in your club sign up first? Ask them for an invite, it&apos;s faster. Questions? Email <a className={textLink} href={"mailto:" + SUPPORT_EMAIL}>{SUPPORT_EMAIL}</a>.</> },
        { title: "Plan it with us", text: "Once you're in, you can book a short call, and we'll help with your idea and your date." },
        { title: "Say hi while you wait", text: <>Come to <a className={textLink} href={OFFICE_HOURS_URL} target="_blank" rel="noopener noreferrer">office hours</a> on Saturdays, 8 to 9 p.m. Eastern.</> },
      ]}
    >
      <Link href="/workspace" className={buttonClasses({ size: "lg" })}>See your sign-up</Link>
      {project.chatUrl ? <a className={buttonClasses({ size: "lg", variant: "outline" })} href={project.chatUrl} target="_blank" rel="noopener noreferrer">Join the group chat</a> : null}
    </Finished>
  );
}
