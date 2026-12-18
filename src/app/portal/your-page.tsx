import { Button, buttonClasses } from "@omelora/sunrise";
import { clubPagePath, clubPageUrl } from "@/lib/fundraise/club-links";
import { makePage } from "./fundraiser/page-action";
import { CopyLink } from "./invite/copy-link";

/** The club's public page: its link, or a button to make it. */
export function YourPage({ id, page, editable }: {
  id: string;
  page: { slug: string; code: string } | null;
  editable: boolean;
}) {
  if (page?.code) {
    return (
      <div className="space-y-3">
        <p className="text-sm leading-relaxed text-muted-foreground">Share this with friends and family. Every gift on it counts for your club.</p>
        <CopyLink label="Your club's page" url={clubPageUrl(page.slug)} />
        <a className={buttonClasses({ variant: "outline", size: "sm" })} href={clubPagePath(page.slug)} target="_blank" rel="noopener noreferrer">View your page</a>
      </div>
    );
  }
  return (
    <form action={makePage} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <p className="text-sm leading-relaxed text-muted-foreground">Your club gets its own page where people can give.</p>
      {editable ? <Button type="submit">Make our page</Button> : null}
    </form>
  );
}
