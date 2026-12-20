import Link from "next/link";
import { Notice, PageHeader, ReviewPage, SectionCard, SectionTitle, buttonClasses } from "@omelora/sunrise";
import { portalData } from "@/lib/fundraise/portal-data";
import { photoCount } from "@/lib/fundraise/save-results";
import { YourPage } from "../your-page";
import { addPhoto, saveResults } from "./actions";
import { ResultsForm } from "./ResultsForm";

export default async function ResultsPage() {
  const teams = await portalData();
  const photos = await Promise.all(teams.map(t => t.results ? photoCount(t.fundraiserId) : 0));

  return (
    <ReviewPage width="sm">
      <PageHeader title="How did it go?" actions={<Link href="/dashboard" className={buttonClasses({ variant: "outline", size: "sm" })}>Back</Link>} />
      {teams.map((t, i) => {
        const p = t.participation.length === 1 ? t.participation[0] : null;
        return (
          <SectionCard key={t.id}>
            {teams.length > 1 ? <div className="mb-4"><SectionTitle>{t.name}</SectionTitle></div> : null}
            {!p ? <Notice>Your club isn&apos;t set up for this project yet.</Notice>
              : !t.fundraiserId ? <YourPage id={p.id} page={t.page} editable={t.editable} />
              : <ResultsForm save={saveResults} addPhoto={addPhoto} id={p.id} saved={t.results} photosSent={photos[i]} locked={!t.editable || !!p.fields["Funds Submitted"]} />}
          </SectionCard>
        );
      })}
    </ReviewPage>
  );
}
