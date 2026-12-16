import Link from "next/link";
import { AuthCard, Button, buttonClasses } from "@omelora/sunrise";
import { auth, signOut } from "@/auth";
import { openSignUp } from "@/lib/phase2/sign-up-token";
import { Finish } from "./finish";

/** Where the link in the sign-up email opens, once it has signed them in. */
export default async function FinishPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  const signUp = openSignUp(t);
  if (!t || !signUp) {
    return (
      <AuthCard title="This link is out of date">
        <p className="text-center text-sm leading-relaxed text-muted-foreground">Sign-up links last one day. Sign up again and we&apos;ll send you a new one.</p>
        <Link href="/signup" className={buttonClasses({ size: "lg", className: "w-full" })}>Sign up your club</Link>
      </AuthCard>
    );
  }
  const email = (await auth())?.user?.email?.trim().toLowerCase();
  if (email !== signUp.email) {
    return (
      <AuthCard title={email ? "You're signed in with a different email" : "Open the link in your email"}>
        <p className="text-center text-sm leading-relaxed text-muted-foreground">We sent a link to <span className="font-medium text-foreground">{signUp.email}</span>. Open it to finish signing up.</p>
        {email ? (
          <form action={async () => { "use server"; await signOut({ redirectTo: "/signin" }); }}>
            <Button type="submit" variant="outline" size="lg" className="w-full">Sign out of {email}</Button>
          </form>
        ) : null}
      </AuthCard>
    );
  }
  return <AuthCard title={`Hi, ${signUp.name.split(" ")[0]}! We're adding your club.`}><Finish token={t} /></AuthCard>;
}
