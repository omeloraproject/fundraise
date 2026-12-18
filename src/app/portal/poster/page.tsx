import { realIdea } from "@/lib/fundraise/idea";
import Link from "next/link";
import { Notice, PageHeader, ReviewPage, SectionCard, SectionTitle, buttonClasses } from "@omelora/sunrise";
import { clubPageUrl } from "@/lib/fundraise/club-links";
import { portalData } from "@/lib/fundraise/portal-data";
import { longDate, str } from "@/lib/fundraise/project-data";
import { read } from "@/lib/fundraise/tables";
import { PrintPoster } from "./print-poster";

export default async function Poster() {
  const [teams, project] = await Promise.all([portalData(), read.currentProject()]);
  return (
    <ReviewPage width="md">
      <PageHeader wrap title="Fundraiser poster" actions={<Link href="/portal/fundraiser" className={buttonClasses({ variant: "outline", size: "sm" })}>Back</Link>} />
      {teams.map(t => {
        const f = t.participation.length === 1 ? t.participation[0].fields : null;
        return (
          <SectionCard key={t.id}>
            <SectionTitle>{t.name}</SectionTitle>
            {f ? (
              <PrintPoster
                donationUrl={t.page?.code ? clubPageUrl(t.page.slug) : ""}
                team={t.name}
                project={str(project?.fields["Project Name"]).trim()}
                idea={realIdea(str(f["Fundraiser Idea"]))}
                date={longDate(str(f["Event Date"]))}
              />
            ) : <div className="mt-4"><Notice>Your club isn&apos;t set up for this project yet.</Notice></div>}
          </SectionCard>
        );
      })}
    </ReviewPage>
  );
}
