import { BRAND } from "@omelora/sunrise/brand";

/** Who is behind the page, for someone who only came here to pay. */
export function SiteFooter() {
  const site = process.env.SITE_URL || BRAND.siteUrl;
  return (
    <footer className="border-t border-border">
      <div className="sr-content-container flex flex-col gap-3 py-10 text-base text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[56ch]">{BRAND.mission} {BRAND.legalLine}</p>
        <p className="flex flex-wrap gap-x-5 gap-y-2"><a className="text-link" href={`${site}/about`}>About us</a><a className="text-link" href={`${site}/fiscal-sponsorship`}>Where money goes</a><a className="text-link" href={`${site}/privacy`}>Privacy</a><a className="text-link" href={`mailto:${BRAND.email}`}>Contact</a></p>
      </div>
    </footer>
  );
}
