import Link from "next/link";
import { buttonClasses, textLink } from "@omelora/sunrise";
import { SUPPORT_EMAIL } from "@/lib/fundraise/links";

/** For someone whose club already signed up. */
export function AlreadyIn({ club, signedIn = false }: { club: string; signedIn?: boolean }) {
  return (
    <div className="space-y-4">
      <p className="text-base leading-relaxed text-foreground">
        Good news: {club} is already signed up! Ask your club&apos;s captain to send you an invite. They can do it from their My Team page.
      </p>
      {signedIn ? null : <Link href="/signin" className={buttonClasses({ size: "lg", className: "w-full sm:w-auto" })}>I&apos;m a captain, sign in</Link>}
      <p className="text-sm text-muted-foreground">Not sure who that is? Email <a className={textLink} href={"mailto:" + SUPPORT_EMAIL}>{SUPPORT_EMAIL}</a>.</p>
    </div>
  );
}
