import { ReviewPage, PageHeader, SectionTitle, SectionCard } from "@omelora/sunrise";
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { accessibleTeams } from '@/lib/phase2/access';
import { listAllRecords } from '@/lib/airtable';

export default async function Portal() {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) redirect('/signin');
  const ids = await accessibleTeams(email);
  if (!ids.length) redirect('/workspace');
  const teams = await listAllRecords<{ 'Team Name'?: string }>('Teams');
  const names = teams.filter(t => ids.includes(t.id)).map(t => t.fields['Team Name'] || 'Team');
  return <ReviewPage><PageHeader title="Overview" /><p className="mt-3">{names.join(', ')}</p><SectionCard><SectionTitle>Computer Lab · Phase 2</SectionTitle><p className="mt-2">January 1 – February 28, 2027. Complete your fundraiser and submit funds by February 28.</p><a className="mt-4 inline-block underline" href="https://calendar.app.google/BqiqHqfscDCxYLoU6">Schedule your kickoff meeting</a></SectionCard><SectionCard><SectionTitle>Resources and support</SectionTitle><p className="mt-2">Office hours: Saturdays, 8–9 p.m. Eastern, starting December 19.</p><div className="mt-3 flex flex-col gap-2"><a className="underline" href="https://meet.google.com/vrc-qcpk-coo">Join office hours</a><a className="underline" href="https://ig.me/j/R0eD1X_8UJkpoYIA/">Join the project Instagram group chat</a><a className="underline" href="mailto:kyra@omelora.org">Email kyra@omelora.org</a></div></SectionCard></ReviewPage>;
}
