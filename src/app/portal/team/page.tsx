import { ReviewPage, PageHeader, SectionCard, SectionTitle } from '@omelora/sunrise';
import { portalData } from '@/lib/phase2/portal-data';
import { listAllRecords } from '@/lib/airtable';
import { links, str } from '@/lib/phase2/project-data';
export default async function TeamPage() {
 const teams = await portalData();
 const [people, terms] = await Promise.all(['Captains','Captains History'].map(table=>listAllRecords<Record<string,unknown>>(table)));
 const today = new Date().toISOString().slice(0,10);
 return <ReviewPage><PageHeader title="My Team"/>{teams.map(team=>{
 const ids = new Set(terms.filter(t=>links(t.fields.Team).includes(team.id)&&str(t.fields['Access Status']).toLowerCase()==='approved'&&!!str(t.fields['Start Date'])&&str(t.fields['Start Date'])<=today&&(!str(t.fields['End Date'])||str(t.fields['End Date'])>today)).flatMap(t=>links(t.fields.Captain)));
 return <SectionCard key={team.id}><SectionTitle>{team.name}</SectionTitle><p className="mt-2">{ids.size} of 5 captain places filled</p><ul className="my-4 space-y-2">{people.filter(p=>ids.has(p.id)).map(p=><li key={p.id}>{str(p.fields.Name)||'Captain'}</li>)}</ul>{team.editable&&ids.size<5&&<a className="underline" href={'mailto:kyra@omelora.org?subject='+encodeURIComponent('Captain invitation request: '+team.name)}>Request to add a captain</a>}<p className="mt-2 text-sm text-muted-foreground">New captains must be verified before receiving access.</p></SectionCard>;
 })}</ReviewPage>;
}
