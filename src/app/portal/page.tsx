import { Kickoff } from './kickoff';
import { connection } from "next/server";
import { ReviewPage, PageHeader, SectionCard, SectionTitle } from '@omelora/sunrise';
import { portalData } from '@/lib/phase2/portal-data';
import { money, str } from '@/lib/phase2/project-data';
export default async function Portal(){
 const teams=await portalData();
 const days=Math.max(0,Math.ceil((Date.parse('2027-02-28T23:59:59-05:00')-(await requestTime()))/86400000));
 return <ReviewPage><PageHeader title="Overview"/><nav className="flex flex-wrap gap-4 text-sm"><a className="underline" href="/portal/fundraiser">My Fundraiser</a><a className="underline" href="/portal/team">My Team</a><a className="underline" href="/portal/resources">Resources</a></nav>{teams.map(t=>{const p=t.participation.length===1?t.participation[0].fields:null;const goal=Number(p?.['Goal Cents']||0)/100;return <SectionCard key={t.id}><SectionTitle>{t.name}</SectionTitle><div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3"><div><p className="text-sm text-muted-foreground">Verified donations</p><p className="text-2xl font-semibold">{money(t.verified)}</p></div><div><p className="text-sm text-muted-foreground">Fundraising goal</p><p className="text-2xl font-semibold">{p?money(goal):'Not set'}</p></div><div><p className="text-sm text-muted-foreground">Days remaining</p><p className="text-2xl font-semibold">{days}</p></div></div>{goal>0&&<progress className="mt-4 w-full" value={Math.max(0,Math.min(t.verified,goal))} max={goal}/>}<p className="mt-4">{p?str(p['Fundraiser Idea'])||'Plan your fundraiser.':'No campaign participation yet.'}</p><a className="mt-3 inline-block underline" href="/portal/fundraiser">My Fundraiser</a>{p ? <Kickoff id={t.participation[0].id} editable={t.editable} scheduled={!!p['Meeting Scheduled']} completed={!!p['Meeting Completed']}/> : <p className="mt-4 text-sm">Kickoff tracking becomes available after campaign approval.</p>}</SectionCard>})}<SectionCard><SectionTitle>Resources and support</SectionTitle><div className="mt-3 flex flex-col gap-2"><a className="underline" href="about:blank">Book kickoff meeting</a><a className="underline" href="https://meet.google.com/vrc-qcpk-coo">Join Saturday office hours, 8–9 p.m. Eastern</a><a className="underline" href="https://ig.me/j/R0eD1X_8UJkpoYIA/">Join Instagram group chat</a><a className="underline" href="mailto:kyra@omelora.org">Contact Omelora</a></div></SectionCard></ReviewPage>;
}

async function requestTime() {
  await connection();
  return Date.now();
}
