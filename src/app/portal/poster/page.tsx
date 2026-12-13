import { ReviewPage, PageHeader, SectionCard, SectionTitle } from '@omelora/sunrise';
import { portalData } from '@/lib/phase2/portal-data';
import { str } from '@/lib/phase2/project-data';
import { PrintPoster } from './print-poster';
export default async function Poster(){
 const teams=await portalData();
 return <ReviewPage><PageHeader title="Fundraiser poster"/>{teams.map(t=><SectionCard key={t.id}><SectionTitle>{t.name}</SectionTitle>{t.participation.length===1?<PrintPoster team={t.name} idea={str(t.participation[0].fields['Fundraiser Idea'])} date={str(t.participation[0].fields['Event Date'])}/>:<p>Set up your campaign participation first.</p>}</SectionCard>)}</ReviewPage>;
}
