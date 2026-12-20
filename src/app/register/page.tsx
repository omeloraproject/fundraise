import { redirect } from "next/navigation";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ club?: string; team?: string }>;
}) {
  const query = await searchParams;
  const code = query.team ?? query.club;

  if (code) {
    redirect(`/join/${encodeURIComponent(code)}`);
  }

  const origin = process.env.NODE_ENV === "development"
    ? "http://localhost:3000"
    : "https://www.omelora.org";

  redirect(`${origin}/projects`);
}
