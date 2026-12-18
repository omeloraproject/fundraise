import Link from "next/link";
import { redirect } from "next/navigation";
import { textLink } from "@omelora/sunrise";
import { auth } from "@/auth";
import { SignInCard } from "@/components/SignInCard";
import { clubQuery } from "@/lib/fundraise/club-links";

/** Auth.js sends errors back here as ?error=…; tell the person what happened. */
function authErrorMessage(code?: string): string | null {
  if (!code) return null;
  if (code === "Verification") {
    return "That code expired or was already used. Enter your email to get a new one.";
  }
  return "Sign-in didn't work. Enter your email to get a new code.";
}

export default async function SignIn({ searchParams }: {
  searchParams: Promise<{ next?: string; club?: string; error?: string }>;
}) {
  const params = await searchParams;
  const club = clubQuery(params.club);
  const registering = params.next === "register";
  const destination = registering ? "/register" + club : "/workspace";

  // Someone who is already signed in has nothing to do here.
  if ((await auth())?.user?.email) redirect(destination);

  return (
    <SignInCard
      title={registering ? "First, what's your email?" : "Sign in to Omelora Fundraise"}
      callbackUrl={destination}
      hint={registering ? "We'll send you a code to keep going. There's no password to remember." : undefined}
      initialError={authErrorMessage(params.error)}
      footer={registering ? (
        <>Already set up your club? <Link href="/signin" className={textLink}>Sign in</Link>.</>
      ) : (
        <>This is for clubs that already signed up.<br />Not signed up yet? <Link href={"/signup" + club} className={textLink}>Sign up your club</Link>.</>
      )}
    />
  );
}
