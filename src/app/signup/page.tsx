import type { Metadata } from "next";
import { Welcome } from "@/components/signup/Welcome";
import { clubFromLink } from "@/lib/phase2/club-invite";
import { SITE, clubQuery } from "@/lib/phase2/club-links";
import { projectId } from "@/lib/phase2/project-data";
import { clubsAlreadyIn, signUpProject } from "@/lib/phase2/signup-data";

export async function generateMetadata(): Promise<Metadata> {
  const project = await signUpProject();
  const title = "Sign up your club to fundraise with Omelora";
  return {
    title,
    description: project.summary,
    openGraph: { title, description: project.summary, url: SITE + "/signup", images: [`${SITE}/api/project-photo/${project.id}`] },
  };
}

/** Sign-up for any club. Clubs on our list have their own link at /join. */
export default async function SignupPage({ searchParams }: { searchParams: Promise<{ club?: string }> }) {
  const { club: code } = await searchParams;
  const [project, found] = await Promise.all([signUpProject(), code ? clubFromLink(code) : null]);
  const club = found?.projectId === projectId() ? found : null;
  const alreadyIn = !!club && (await clubsAlreadyIn()).has(club.teamId);
  return <Welcome project={project} club={club?.name} alreadyIn={alreadyIn} href={"/register" + (club ? clubQuery(code) : "")} />;
}
