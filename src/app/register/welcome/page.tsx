import Link from "next/link";
import { buttonClasses, textLink } from "@omelora/sunrise";
import { Finished } from "@/components/signup/Finished";
import { portalData } from "@/lib/fundraise/portal-data";
import { signUpProject } from "@/lib/fundraise/signup-data";

/** Right after a club gets in. */
export default async function WelcomePage() {
  const [teams, project] = await Promise.all([portalData(), signUpProject()]);
  return (
    <Finished
      title="You're in!"
      text={`${teams.length === 1 ? teams[0].name : "Your club"} is fundraising for ${project.name}. Let's plan it together.`}
      next={[
        { title: "Meet with us", text: "Pick a time that works for you. After you book, press \"I booked it\" on your club's home so we know." },
        { title: "Invite your other leaders", text: <>Your club can have up to five captains. <Link className={textLink} href="/portal/team">Send invites</Link></> },
        { title: "Share your club's page", text: "We're making it now. You'll find the link on your club's home in a minute." },
      ]}
    >
      {project.bookingUrl ? <a className={buttonClasses({ size: "lg" })} href={project.bookingUrl} target="_blank" rel="noopener noreferrer">Book your kickoff call</a> : null}
      <Link className={buttonClasses({ size: "lg", variant: project.bookingUrl ? "outline" : "primary" })} href="/portal">Go to your club&apos;s home</Link>
    </Finished>
  );
}
