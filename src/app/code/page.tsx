import { AuthCard } from "@omelora/sunrise";
import { CodeForm } from "@/components/CodeForm";
import { safeNext } from "@/lib/phase2/sign-in-code";

/**
 * Where the link under the code in our email opens, for people who closed the page.
 * The code is filled in, but they press the button: school mail filters open every link, and that would use it up.
 */
export default async function CodePage({ searchParams }: { searchParams: Promise<{ email?: string; code?: string; next?: string }> }) {
  const { email = "", code = "", next } = await searchParams;
  return (
    <AuthCard title="Enter your code">
      <CodeForm email={email} next={safeNext(next)} code={code.replace(/\D/g, "").slice(0, 6)} />
    </AuthCard>
  );
}
