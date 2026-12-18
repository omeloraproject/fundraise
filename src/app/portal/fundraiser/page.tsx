import { Fragment } from 'react';
import Link from 'next/link';
import { Notice, PageHeader, ReviewPage, SectionCard, SectionTitle, buttonClasses } from '@omelora/sunrise';
import { portalData } from '@/lib/fundraise/portal-data';
import { str, today } from '@/lib/fundraise/project-data';
import { realIdea } from '@/lib/fundraise/idea';
import { read } from '@/lib/fundraise/tables';
import { OtherFundraisers } from './OtherFundraisers';
import { FundraiserForm } from './FundraiserForm';
import { YourPage } from '../your-page';

export default async function Fundraiser() {
  const [teams, project] = await Promise.all([portalData(), read.currentProject()]);
  const projectName = str(project?.fields['Project Name']).trim();
  const several = teams.length > 1;

  return (
    <ReviewPage width="md">
      <PageHeader title="My Fundraiser" wrap actions={<div className="flex flex-wrap gap-2">
        <Link href="/portal/change" className={buttonClasses({ variant: 'outline', size: 'sm' })}>Something changed?</Link>
        <Link href="/portal/poster" className={buttonClasses({ variant: 'outline', size: 'sm' })}>Make a poster</Link>
      </div>} />
      {teams.map(t => {
        if (t.participation.length !== 1) {
          return <Fragment key={t.id}><SectionCard><SectionTitle>{projectName || t.name}</SectionTitle>{several ? <p className="mt-1 text-sm text-muted-foreground">{t.name}</p> : null}<div className="mt-4"><Notice>Your club isn&apos;t set up for this project yet. Contact Omelora to get started.</Notice></div></SectionCard><OtherFundraisers teamId={t.id} editable={t.canEdit} club={several ? t.name : ''} /></Fragment>;
        }
        const [participation] = t.participation;
        const f = participation.fields;
        return (
          <Fragment key={t.id}>
          <SectionCard>
            <SectionTitle>{projectName || t.name}</SectionTitle>
            {several ? <p className="mt-1 text-sm text-muted-foreground">{t.name}</p> : null}
            {t.requests.cancelled ? <div className="mt-4"><Notice>This fundraiser is cancelled. Email us if you want to start again.</Notice></div> : <div className="mt-4"><YourPage id={participation.id} page={t.page} editable={t.editable} /></div>}
            {t.results || (str(f['Event Date']) && str(f['Event Date']) <= today()) ? (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                <p className="text-sm text-muted-foreground">{t.results ? 'You told us how it went. Thank you!' : 'Once your event is over, tell us how it went.'}</p>
                <Link className={buttonClasses({ variant: 'outline', size: 'sm' })} href="/portal/results">{t.results ? 'See your answers' : 'Tell us how it went'}</Link>
              </div>
            ) : null}
            <FundraiserForm
              id={participation.id}
              editable={t.editable}
              idea={realIdea(str(f['Fundraiser Idea']))}
              method={str(f['Fundraiser Type']) || 'donation'}
              goal={Number(f['Goal Cents'] || 0) / 100}
              date={str(f['Event Date'])}
              min={str(project?.fields['Campaign Start'])}
              max={str(project?.fields['Campaign End'])}
            />
          </SectionCard>
          <OtherFundraisers teamId={t.id} editable={t.canEdit} club={several ? t.name : ''} />
          </Fragment>
        );
      })}
    </ReviewPage>
  );
}
