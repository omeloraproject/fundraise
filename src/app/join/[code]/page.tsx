import { notFound, redirect } from "next/navigation";
import { clubFromLink } from "@/lib/fundraise/club-invite";
import { signUpProject } from "@/lib/fundraise/signup-data";

export default async function JoinPage({
  params
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const club = await clubFromLink(code);
  if (!club) notFound();

  const project = await signUpProject(club.projectId);
  if (!project.slug) notFound();

  const origin = process.env.NODE_ENV === "development"
    ? "http://localhost:3000"
    : "https://www.omelora.org";

  const url = new URL(
    `/projects/${encodeURIComponent(project.slug)}`,
    origin
  );

  url.searchParams.set("register", "true");
  url.searchParams.set("team", code);

  redirect(url.toString());
}
