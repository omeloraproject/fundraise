import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { Welcome } from "@/components/signup/Welcome";
import { clubFromLink } from "@/lib/phase2/club-invite";
import { SITE } from "@/lib/phase2/club-links";
import { projectId } from "@/lib/phase2/project-data";
import { clubsAlreadyIn, signUpProject } from "@/lib/phase2/signup-data";

type Props = { params: Promise<{ code: string }> };
const findClub = cache(async (code: string) => {
  const club = await clubFromLink(code);
  return club?.projectId === projectId() ? club : null;
});

/** What people see when the link is sent in a message. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const [club, project] = await Promise.all([findClub(code), signUpProject()]);
  if (!club) return { title: "Omelora Fundraise" };
  const title = `${club.name}, let's fundraise together!`;
  return {
    title,
    description: project.summary,
    openGraph: { title, description: project.summary, url: `${SITE}/join/${code}`, images: [`${SITE}/api/project-photo/${project.id}`] },
  };
}

/** Where a club's sign-up link opens. */
export default async function JoinPage({ params }: Props) {
  const { code } = await params;
  const [club, project, taken] = await Promise.all([findClub(code), signUpProject(), clubsAlreadyIn()]);
  if (!club) notFound();
  return <Welcome project={project} club={club.name} alreadyIn={taken.has(club.teamId)} href={"/register?club=" + code} />;
}
