import Link from "next/link";
import { Notice, PageHeader, ReviewPage, SectionCard, SectionTitle, buttonClasses, textLink } from "@omelora/sunrise";
import { SUPPORT_EMAIL } from "@/lib/fundraise/links";
import { portalData } from "@/lib/fundraise/portal-data";
import { longDate, projectId, str, today } from "@/lib/fundraise/project-data";
import { read } from "@/lib/fundraise/tables";
import { ChangeForm } from "./ChangeForm";
import { eventDates } from "./dates";

export default async function ChangePage() {
  const [teams, projects] = await Promise.all([portalData(), read.projects()]);
  const project = projects.find(p => p.id === projectId())?.fields;
  const { min, max } = eventDates(str(project?.["Campaign Start"]), str(project?.["Campaign End"]), today());
  const email = <a className={textLink} href={"mailto:" + SUPPORT_EMAIL}>{SUPPORT_EMAIL}</a>;

  return (
    <ReviewPage width="sm">
      <PageHeader title="Something changed?" actions={<Link href="/dashboard" className={buttonClasses({ variant: "outline", size: "sm" })}>Back</Link>} />
      {teams.map(t => {
        const p = t.participation.length === 1 ? t.participation[0] : null;
        const settled = !!t.results || !!p?.fields["Funds Submitted"];
        const date = str(p?.fields["Event Date"]);
        return (
          <SectionCard key={t.id}>
            {teams.length > 1 ? <div className="mb-4"><SectionTitle>{t.name}</SectionTitle></div> : null}
            {!p ? <Notice>Your club isn&apos;t set up for this project yet. Email {email} if you think it should be.</Notice>
              : t.requests.cancelled ? <Notice>This fundraiser is cancelled. Want to start again? Email {email}.</Notice>
              : !t.editable ? <Notice>Only captains can change this. Need something? Email {email}.</Notice>
              : <ChangeForm id={p.id} date={date} dateText={longDate(date)} min={min} max={max}
                  canChangePlans={!settled} canMove={!settled && (!max || min <= max)} help={t.requests.help?.note ?? ""} cancel={t.requests.cancel?.note ?? ""} />}
          </SectionCard>
        );
      })}
    </ReviewPage>
  );
}
