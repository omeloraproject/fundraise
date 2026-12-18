import { notFound, redirect } from "next/navigation";
import { clubFromLink } from "@/lib/fundraise/club-invite";
import { projectPageUrl } from "@/lib/fundraise/club-links";

/** A club's own sign-up link. Opens its project's page on omelora.org with the club filled in. */
export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const club = await clubFromLink(code);
  if (!club) notFound();
  redirect(projectPageUrl(club.projectId, code));
}
