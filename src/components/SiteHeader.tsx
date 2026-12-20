import Link from "next/link";
import { textLink } from "@omelora/sunrise";
import { LOGO_URL } from "@/lib/format";

/** The top of every page that anyone can open. */
export function SiteHeader({ signIn = false, fundraise = false, registration = false }: {
  /** Show a sign-in link on the right. */
  signIn?: boolean;
  fundraise?: boolean;
  registration?: boolean;
}) {
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a href={fundraise ? "/" : "https://omelora.org"} className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_URL} alt="" className="h-9 w-9 rounded-lg object-cover" />
          <span className="text-base font-semibold text-foreground">{registration ? (
            <span className="flex items-center gap-3">
              <span>Omelora</span>
              <span aria-hidden="true" className="text-muted-foreground">|</span>
              <span className="font-medium">Fundraise</span>
            </span>
          ) : fundraise ? "Fundraise" : "Omelora"}</span>
        </a>
        {signIn ? (
          <div className="flex items-center gap-1.5 text-sm">
            {registration && (
              <span className="hidden text-muted-foreground sm:inline">
                Already registered?
              </span>
            )}
            <Link href="/signin" className={textLink}>Sign in</Link>
          </div>
        ) : null}
      </div>
    </header>
  );
}
