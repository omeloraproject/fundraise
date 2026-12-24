import type { ReactNode } from "react";
import Link from "next/link";
import { buttonClasses, Logo } from "@omelora/sunrise";

/** The top of every page that anyone can open. The same logo and height as the main site and Bridge. */
export function SiteHeader({ signIn = false, registration = false, action }: {
  /** Show a sign-in link on the right. */
  signIn?: boolean;
  fundraise?: boolean;
  registration?: boolean;
  /** Anything else for the right side. */
  action?: ReactNode;
}) {
  return (
    <header className="sr-content-container flex h-[76px] items-center justify-between gap-4">
      <Logo />
      {signIn ? (
        <div className="flex items-center gap-2 text-base">
          {registration ? <span className="hidden text-muted-foreground sm:inline">Already registered?</span> : null}
          <Link href="/signin" className={buttonClasses({ variant: "ghost" })}>Sign in</Link>
        </div>
      ) : action}
    </header>
  );
}
