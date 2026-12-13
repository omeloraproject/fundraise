import { ReviewPage, PageHeader, SectionTitle } from "@omelora/sunrise";
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { listAllRecords } from '@/lib/airtable';

const links=(v:unknown):string[]=>Array.isArray(v)?v.filter((x):x is string=>typeof x==='string'):[];
const value=(v:unknown)=>typeof v==='string'?v:'';
export default async function Admin(){
 const session=await auth();if(!session?.user?.email)redirect('/signin');
 const admins=(process.env.FUNDRAISE_ADMIN_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
 if(!admins.includes(session.user.email.toLowerCase()))redirect('/portal');
 const [campaigns,history,teams,captains,advisors,contributions,recruitment]=await Promise.all([
  listAllRecords<Record<string,unknown>>('Projects'),listAllRecords<Record<string,unknown>>('Teams History'),listAllRecords<Record<string,unknown>>('Teams'),
  listAllRecords<Record<string,unknown>>('Captains History'),listAllRecords<Record<string,unknown>>('Advisors History'),listAllRecords<Record<string,unknown>>('Donations'),listAllRecords<Record<string,unknown>>('Recruitments')]);
 const campaign=campaigns.find(c=>c.id===(process.env.FUNDRAISE_PROJECT_ID || 'recK4yJnH8E1buTX6'));
 const participation=history.filter(h=>campaign&&links(h.fields.Project).includes(campaign.id));
 const names=new Map(teams.map(t=>[t.id,value(t.fields['Team Name'])]));
 const verified=contributions.filter(c=>campaign&&links(c.fields['Linked Project']).includes(campaign.id)&&c.fields.Status==='Verified'&&!c.fields['Refunded At']).reduce((sum,c)=>sum+Math.round((Number(c.fields.Value)||0)*100),0);
 const counts={targeted:recruitment.filter(r=>campaign&&links(r.fields.Project).includes(campaign.id)&&['Selected','Provisional shortlist'].includes(String(r.fields['Selection Status']))).length,registered:participation.length,meetingCompleted:participation.filter(p=>p.fields['Meeting Completed']).length,fundsSubmitted:participation.filter(p=>p.fields['Funds Submitted']).length};
 return <ReviewPage><PageHeader title="Overview" /><p className="mt-2 text-muted-foreground">Internal overview · January 1–February 28, 2027</p><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Object.entries({...counts,verifiedUSD:`$${(verified/100).toLocaleString()}`}).map(([key,n])=><div key={key} className="rounded-lg border border-border p-4"><p className="text-sm capitalize text-muted-foreground">{key.replace(/([A-Z])/g,' $1')}</p><p className="mt-2 text-2xl font-semibold">{n}</p></div>)}</div>
<div className="mt-2">
  <Link href="/admin/recruitments"
    className="inline-block rounded border px-4 py-2 text-sm">
    Review recruitment applications
  </Link>
</div>
<SectionTitle>Teams requiring review</SectionTitle><div className="mt-4 overflow-x-auto"><table className="w-full text-left"><thead><tr><th className="border-b p-3">Team</th><th className="border-b p-3">Stage</th><th className="border-b p-3">Review</th><th className="border-b p-3">Captains</th><th className="border-b p-3">Advisors</th></tr></thead><tbody>{participation.map(p=>{const teamId=links(p.fields.Team)[0]||'';return <tr key={p.id}><td className="border-b p-3">{names.get(teamId)||teamId}</td><td className="border-b p-3">{value(p.fields.Stage)||'Unknown'}</td><td className="border-b p-3">{value(p.fields['Review Status'])||'Unknown'}</td><td className="border-b p-3">{captains.filter(c=>links(c.fields.Team).includes(teamId)).length}</td><td className="border-b p-3">{advisors.filter(a=>links(a.fields.Team).includes(teamId)).length}</td></tr>})}</tbody></table></div></ReviewPage>;
}
