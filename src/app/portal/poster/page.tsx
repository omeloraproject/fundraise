import { clubCampaigns } from '@/lib/phase2/givebutter-clubs';
import { listAllRecords } from '@/lib/airtable';
import { links } from '@/lib/phase2/project-data';
import { ReviewPage, PageHeader, SectionCard, SectionTitle } from '@omelora/sunrise';
import { portalData } from '@/lib/phase2/portal-data';
import { str } from '@/lib/phase2/project-data';
import { PrintPoster } from './print-poster';
export default async function Poster(){
 const teams=await portalData();
 const rows=await listAllRecords<Record<string,unknown>>('Team Fundraisers'); const campaigns=clubCampaigns();
 return <ReviewPage><PageHeader title="Fundraiser poster"/>{teams.map(t=><SectionCard key={t.id}><SectionTitle>{t.name}</SectionTitle>{t.participation.length===1?<PrintPoster donationUrl={rows.filter(r=>links(r.fields['Teams History']).includes(t.participation[0].id)&&links(r.fields['Linked Team']).includes(t.id)&&campaigns[r.id]).map(r=>'https://fundraise.omelora.org/give/'+r.id)[0]||''} team={t.name} idea={str(t.participation[0].fields['Fundraiser Idea'])} date={str(t.participation[0].fields['Event Date'])}/>:<p>Set up your campaign participation first.</p>}</SectionCard>)}</ReviewPage>;
}
