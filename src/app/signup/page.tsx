import { connection } from "next/server";
import { redirect } from "next/navigation";
import { projectPageUrl } from "@/lib/phase2/club-links";
import { projectId } from "@/lib/phase2/project-data";

/** Clubs sign up on the current project's page on omelora.org. This keeps old links working. */
export default async function SignupPage({ searchParams }: { searchParams: Promise<{ club?: string }> }) {
  await connection();
  redirect(projectPageUrl(projectId(), (await searchParams).club));
}
