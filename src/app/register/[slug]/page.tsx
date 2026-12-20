import { notFound, redirect } from "next/navigation";
import { clubFromLink } from "@/lib/fundraise/club-invite";
import { isClubCode } from "@/lib/fundraise/club-links";
import { signUpProjectBySlug } from "@/lib/fundraise/signup-data";

export default async function RegisterPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ team?: string; club?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const code = query.team ?? query.club;

  if (code !== undefined && !isClubCode(code)) notFound();
  if (query.team && query.club && query.team !== query.club) notFound();

  const project = await signUpProjectBySlug(slug);
  if (!project?.slug) notFound();

  if (code) {
    const invited = await clubFromLink(code);
    if (!invited || invited.projectId !== project.id) notFound();
  }

  const origin = process.env.NODE_ENV === "development"
    ? "http://localhost:3000"
    : "https://www.omelora.org";

  const url = new URL(
    `/projects/${encodeURIComponent(project.slug)}`,
    origin
  );

  url.searchParams.set("register", "true");

  if (code) url.searchParams.set("team", code);

  redirect(url.toString());
}
