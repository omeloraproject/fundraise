import Link from "next/link";
import { buttonClasses, textLink } from "@omelora/sunrise";
import { Finished } from "@/components/signup/Finished";
import { confirmationProject } from "@/lib/fundraise/confirmation-project";

/** Right after a club gets in. */
export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const { project: id } = await searchParams;
  const project = await confirmationProject(id, true);
  return (
    <Finished
      title="You're in!"
      text={`Your club is fundraising for ${project.name}. Let's plan it together.`}
      next={[
        { title: "Meet with us", text: "Pick a time that works for you. After you book, press \"I booked it\" on your club's home so we know." },
        { title: "Invite your other leaders", text: <>Your club can have up to five captains. <Link className={textLink} href="/portal/team">Send invites</Link></> },
        { title: "Share your club's page", text: "We're making it now. You'll find the link on your club's home in a minute." },
      ]}
    >
      {project.bookingUrl ? <a className={buttonClasses({ size: "lg" })} href={project.bookingUrl} target="_blank" rel="noopener noreferrer">Book your kickoff call</a> : null}
      <Link className={buttonClasses({ size: "lg", variant: project.bookingUrl ? "outline" : "primary" })} href="/dashboard">View your club&apos;s fundraiser</Link>
    </Finished>
  );
}
