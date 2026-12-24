import Link from "next/link";
import { buttonClasses, Logo } from "@omelora/sunrise";

/** The top of every page that anyone can open. The same logo and height as the main site and Bridge. */
export function SiteHeader({ signIn = false, registration = false }: {
  /** Show a sign-in link on the right. */
  signIn?: boolean;
  fundraise?: boolean;
  registration?: boolean;
}) {
  return (
    <header className="sr-content-container flex h-[76px] items-center justify-between gap-4">
      <Logo />
      {signIn ? (
        <div className="flex items-center gap-2 text-base">
          {registration ? <span className="hidden text-muted-foreground sm:inline">Already registered?</span> : null}
          <Link href="/signin" className={buttonClasses({ variant: "ghost" })}>Sign in</Link>
        </div>
      ) : null}
    </header>
  );
}
