import "server-only";
import { connection } from "next/server";
import { formatUsd, longDate } from "@/lib/format";
import { teamsWithCaptains } from "./access";
import { httpsUrl, links, projectId, str } from "./project-data";
import { read } from "./tables";

const num = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : 0;

/** What the sign-up pages say about the current project. */
export async function signUpProject(id = projectId()) {
  // Never save these pages at build time: sign-ups can open or close any day.
  await connection();
  const fields = (await read.projects()).find(p => p.id === id)?.fields ?? {};
  const [goal, clubs] = [num(fields["Fundraising Goal"]), num(fields["Club Target"])];
  const [start, end] = [str(fields["Campaign Start"]), str(fields["Campaign End"])];
  return {
    id,
    slug: str(fields.Slug).trim(),
    href: str(fields.Slug).trim()
      ? "https://www.omelora.org/projects/" + encodeURIComponent(str(fields.Slug).trim())
      : "https://www.omelora.org/projects",
    name: str(fields["Project Name"]).trim(),
    summary: str(fields.Summary).trim(),
    story: str(fields["Project Summary"]).trim(),
    open: fields["Registration Open"] === true,
    start,
    end,
    /** "January 1 to February 28, 2027", or empty. */
    dates: start && end ? `${longDate(start).replace(start.slice(0, 4) === end.slice(0, 4) ? /, \d{4}$/ : /$^/, "")} to ${longDate(end)}` : "",
    goal: goal ? formatUsd(goal) : "",
    clubs,
    /** What each club would raise if they split the goal evenly. */
    share: goal && clubs ? Math.ceil(goal / clubs) : 0,
    bookingUrl: httpsUrl(fields["Booking URL"]),
    chatUrl: httpsUrl(fields["Group Chat URL"]),
  };
}
/** Clubs that already signed up for the current project and have a captain. Their friends need an invite. */
export async function clubsAlreadyIn(id = projectId()) {
  const [participations, captained] = await Promise.all([read.participations(), teamsWithCaptains()]);
  return new Set(participations.filter(p => links(p.fields.Project).includes(id))
    .flatMap(p => links(p.fields.Team)).filter(id => captained.has(id)));
}
export type SignUpProject = Awaited<ReturnType<typeof signUpProject>>;


/** Resolve a registration project by its public slug. */
export async function signUpProjectBySlug(slug: string) {
  await connection();
  const row = (await read.projects()).find(
    p => str(p.fields.Slug).trim() === slug
  );
  return row ? signUpProject(row.id) : null;
}

/** Projects currently accepting club registrations. */
export async function openSignUpProjects() {
  await connection();
  const rows = (await read.projects()).filter(
    p => p.fields["Registration Open"] === true &&
      str(p.fields.Slug).trim()
  );
  return Promise.all(rows.map(p => signUpProject(p.id)));
}
