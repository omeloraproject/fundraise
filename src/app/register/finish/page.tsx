import { FundraiseAuthCard } from "@/components/signup/FundraiseAuthCard";
import Link from "next/link";
import { Button, buttonClasses } from "@omelora/sunrise";
import { CodeForm } from "@/components/CodeForm";
import { auth, signOut } from "@/auth";
import { resolveRegistration } from "@/lib/fundraise/resolve-registration";
import { Finish } from "./finish";

/** Where people land once the code from their sign-up has signed them in. */
export default async function FinishPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  const pending = await resolveRegistration(t);
  const signUp = pending?.answers;
  if (!t || !signUp) {
    return (
      <FundraiseAuthCard title="This sign-up is out of date">
        <p className="text-center text-sm leading-relaxed text-muted-foreground">Sign-ups have to be finished in a day. Sign up again and we&apos;ll send you a new code.</p>
        <Link href="/signup" className={buttonClasses({ size: "lg", className: "w-full" })}>Sign up your club</Link>
      </FundraiseAuthCard>
    );
  }
  const email = (await auth())?.user?.email?.trim().toLowerCase();
  if (!email) return <FundraiseAuthCard title="Enter your code"><CodeForm email={signUp.email} next={"/register/finish?t=" + t} /></FundraiseAuthCard>;
  if (email !== signUp.email) {
    return (
      <FundraiseAuthCard title="You're signed in with a different email">
        <p className="text-center text-sm leading-relaxed text-muted-foreground">We sent a code to <span className="font-medium text-foreground">{signUp.email}</span>. Enter it to finish signing up.</p>
        <form action={async () => { "use server"; await signOut({ redirectTo: "/register/finish?t=" + t }); }}>
          <Button type="submit" variant="outline" size="lg" className="w-full">Sign out of {email}</Button>
        </form>
      </FundraiseAuthCard>
    );
  }
  return <FundraiseAuthCard title={`Hi, ${signUp.name.split(" ")[0]}! We're adding your club.`}><Finish token={t} /></FundraiseAuthCard>;
}
