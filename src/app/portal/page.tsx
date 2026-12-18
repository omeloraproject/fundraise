import { Fragment } from 'react';
import Link from 'next/link';
import { BookOpen, HandHeart, LifeBuoy, Link2, Mail, MessageCircle, Users, Video } from 'lucide-react';
import { eventDates } from './change/dates';
import { SignOut } from './sign-out';
import { NextStep } from './next-step';
import { YourPage } from './your-page';
import { DashboardPage, DashboardHeader, LinkCard, ProgressBar, SectionLabel, SummaryCard } from '@omelora/sunrise';
import { GROUP_CHAT_URL, OFFICE_HOURS_URL, SUPPORT_EMAIL } from '@/lib/fundraise/links';
import { nextStep, type ClubProgress } from '@/lib/fundraise/next-step';
import { portalData } from '@/lib/fundraise/portal-data';
import { httpsUrl, longDate, money, str, today } from '@/lib/fundraise/project-data';
import { read } from '@/lib/fundraise/tables';
import { realIdea } from '@/lib/fundraise/idea';

function Stat({ label, value }: { label: string; value: string | number }) {
  return <div><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{value}</p></div>;
}

export default async function Portal() {
  const [teams, project] = await Promise.all([portalData(), read.currentProject()]);
  const now = today();
  const projectEnd = str(project?.fields['Campaign End']);
  const projectName = str(project?.fields['Project Name']).trim() || 'Your fundraiser';
  const start = str(project?.fields['Campaign Start']);
  // Before fundraising opens, count to the start; during, count to the end.
  const window = !projectEnd ? null
    : start && now < start ? { label: 'Fundraising starts', value: longDate(start, 'short') }
    : { label: 'Days left to fundraise', value: Math.max(0, Math.round((Date.parse(projectEnd) - Date.parse(now)) / 86400000)) };

  return (
    <DashboardPage>
      <DashboardHeader title={teams.length === 1 ? teams[0].name : 'Your clubs'} />
      {teams.map(t => {
        const p = t.participation.length === 1 ? t.participation[0].fields : null;
        const goal = Number(p?.['Goal Cents'] || 0) / 100;
        const progress: ClubProgress | null = p && {
          kickoffBooked: !!p['Meeting Scheduled'],
          kickoffDone: !!p['Meeting Completed'],
          eventDate: str(p['Event Date']),
          hasIdea: !!realIdea(str(p['Fundraiser Idea'])),
          hasPage: !!t.page?.code,
          raised: t.verified,
          resultsSent: !!t.results,
          toSend: t.results?.net ?? 0,
          fundsSubmitted: !!p['Funds Submitted'],
          cancelled: !!t.requests.cancelled,
          today: now,
          projectEnd,
        };
        return (
          <Fragment key={t.id}>
            {progress ? (
              <NextStep
                id={t.participation[0].id}
                club={teams.length > 1 ? t.name : ''}
                editable={t.editable}
                page={t.page}
                bookingUrl={httpsUrl(project?.fields['Booking URL'])}
                requests={t.requests}
                dates={eventDates(str(project?.fields['Campaign Start']), projectEnd, now)}
                progress={progress}
              />
            ) : null}
            <SummaryCard title={teams.length === 1 ? projectName : `${t.name} for ${projectName}`} icon={<HandHeart className="h-4 w-4" />}>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Stat label="Raised so far" value={money(t.verified)} />
                <Stat label="Goal" value={p ? money(goal) : 'Not set'} />
                <Stat label="Event date" value={longDate(str(p?.['Event Date']), 'short') || 'Not set'} />
                {window ? <Stat label={window.label} value={window.value} /> : null}
              </div>
              {goal > 0 ? <div className="mt-5"><ProgressBar value={t.verified} max={goal} label={`${money(t.verified)} of ${money(goal)} raised`} /></div> : null}
              <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
                {p ? realIdea(str(p['Fundraiser Idea'])) || 'You haven\'t picked an idea yet. We\'ll help you choose one on your kickoff call.' : 'Your club isn\'t set up for this project yet. Email us if you think it should be.'}
              </p>
            </SummaryCard>
            {progress && t.page?.code && !['share', 'cancelled'].includes(nextStep(progress)) ? <SummaryCard title="Your page" icon={<Link2 className="h-4 w-4" />} iconClassName="bg-pink-500"><YourPage id={t.participation[0].id} page={t.page} editable={t.editable} /></SummaryCard> : null}
          </Fragment>
        );
      })}
      <section className="flex flex-col gap-3">
        <SectionLabel className="px-1">Plan your fundraiser</SectionLabel>
        <LinkCard link={Link} href="/portal/fundraiser" title="My Fundraiser" description="Update your idea, goal and date" icon={<HandHeart className="h-5 w-5" />} iconClassName="bg-primary text-white" />
        <LinkCard link={Link} href="/portal/team" title="My Team" description="Invite up to five captains" icon={<Users className="h-5 w-5" />} iconClassName="bg-violet-500 text-white" />
        <LinkCard link={Link} href="/portal/resources" title="Resources" description="Project materials and your poster" icon={<BookOpen className="h-5 w-5" />} iconClassName="bg-green-500 text-white" />
      </section>
      <section className="flex flex-col gap-3">
        <SectionLabel className="px-1">Get help</SectionLabel>
        <LinkCard link={Link} href="/portal/change" title="Something changed?" description="Move your date, cancel or ask for help" icon={<LifeBuoy className="h-5 w-5" />} />
        <LinkCard external href={OFFICE_HOURS_URL} title="Office hours" description="Saturdays, 8 to 9 p.m. Eastern" icon={<Video className="h-5 w-5" />} />
        <LinkCard external href={GROUP_CHAT_URL} title="Instagram group chat" description="Updates from Omelora and other clubs" icon={<MessageCircle className="h-5 w-5" />} />
        <LinkCard href={'mailto:' + SUPPORT_EMAIL} title="Email us" description={SUPPORT_EMAIL} icon={<Mail className="h-5 w-5" />} />
      </section>
      <SignOut />
    </DashboardPage>
  );
}
