import { notFound, redirect } from "next/navigation";
import { AuthCard } from "@omelora/sunrise";
import { auth } from "@/auth";
import { eventDates } from "@/app/portal/change/dates";
import { AlreadyIn } from "@/components/signup/AlreadyIn";
import { accessibleTeams } from "@/lib/fundraise/access";
import { getClubOptions } from "@/lib/fundraise/admin-data";
import { clubFromLink } from "@/lib/fundraise/club-invite";
import { isClubCode } from "@/lib/fundraise/club-links";
import { projectId, today } from "@/lib/fundraise/project-data";
import { submitRecruitment } from "@/lib/fundraise/recruitment-service";
import { clubsAlreadyIn, signUpProject } from "@/lib/fundraise/signup-data";
import { SignUpForm } from "./SignUpForm";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ club?: string }> }) {
  const { club } = await searchParams;
  const code = isClubCode(club) ? club : "";
  const signin = "/signin?next=register" + (code ? "&club=" + code : "");
  const email = (await auth())?.user?.email;
  if (!email) redirect(signin);

  const [invited, clubs, project, taken] = await Promise.all([
    code ? clubFromLink(code) : null,
    code ? [] : getClubOptions(),
    signUpProject(),
    clubsAlreadyIn(),
  ]);
  if (code && invited?.projectId !== projectId()) notFound();
  if (!project.open) {
    return (
      <AuthCard title="Sign-ups aren't open yet">
        <p className="text-center text-sm leading-relaxed text-muted-foreground">Check back soon to set up your club.</p>
      </AuthCard>
    );
  }

  if (invited && taken.has(invited.teamId)) {
    if ((await accessibleTeams(email)).includes(invited.teamId)) redirect("/portal");
    return <AuthCard title="Your club is already in"><AlreadyIn club={invited.name} signedIn /></AuthCard>;
  }

  /** Where to go next, or nothing if it didn't save. */
  async function submit(form: FormData): Promise<string> {
    "use server";
    const email = (await auth())?.user?.email;
    if (!email) return signin;
    try {
      return await submitRecruitment(form, email, code) ? "/register/welcome" : "/register/thanks";
    } catch (error) {
      console.error("Couldn't save a sign-up", error);
      return "";
    }
  }

  return (
    <SignUpForm
      clubs={clubs.map(c => ({ ...c, taken: taken.has(c.id) }))}
      code={code}
      club={invited?.name ?? ""}
      email={email}
      projectId={project.id}
      share={project.share}
      dates={eventDates(project.start, project.end, today())}
      datesText={project.dates}
      submit={submit}
    />
  );
}
