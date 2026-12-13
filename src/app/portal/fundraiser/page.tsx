import { clubCampaigns } from '@/lib/phase2/givebutter-clubs';
import { listAllRecords } from '@/lib/airtable';
import { links } from '@/lib/phase2/project-data';
import { createFundraiser } from './create-action';
import { ReviewPage, PageHeader, SectionCard, SectionTitle, Button, Input } from '@omelora/sunrise';
import { portalData } from '@/lib/phase2/portal-data';
import { str } from '@/lib/phase2/project-data';
import { saveFundraiser } from './actions';
export default async function Fundraiser(){
 const teams=await portalData();
 const rows=await listAllRecords<Record<string,unknown>>('Team Fundraisers');
 const campaigns=clubCampaigns();
 return <ReviewPage><PageHeader title="My Fundraiser"/><a href="/portal" className="underline">Back to overview</a>{teams.map(t=><SectionCard key={t.id}><SectionTitle>{t.name}</SectionTitle>{rows.filter(r=>t.participation.length===1&&links(r.fields['Teams History']).includes(t.participation[0].id)&&links(r.fields['Linked Team']).includes(t.id)&&campaigns[r.id]).map(r=><p key={r.id}><a className="underline" href={'/give/'+r.id}>Open your fundraising page</a></p>)}{t.participation.length!==1?<p>No unique approved campaign participation is available. Contact Omelora to get set up.</p>:<><form action={saveFundraiser} className="mt-4 flex flex-col gap-4"><input type="hidden" name="id" value={t.participation[0].id}/><fieldset disabled={!t.editable} className="flex flex-col gap-4"><label>Fundraiser idea<textarea name="idea" required maxLength={2000} className="block w-full rounded-md border p-3" defaultValue={str(t.participation[0].fields['Fundraiser Idea'])}/></label><label>Method<select name="method" className="block w-full rounded-md border p-3" defaultValue={str(t.participation[0].fields['Fundraiser Type'])||'donation'}>{['donation','ticketed-event','product-sale','offline','hybrid'].map(m=><option key={m} value={m}>{m}</option>)}</select></label><label>Goal (USD)<Input name="goal" type="number" min="0" max="1000000" step="0.01" required defaultValue={Number(t.participation[0].fields['Goal Cents']||0)/100}/></label><label>Event date<Input name="date" type="date" min="2027-01-01" max="2027-02-28" defaultValue={str(t.participation[0].fields['Event Date'])}/></label><Button type="submit">Save fundraiser</Button></fieldset></form>{t.editable&&<form action={createFundraiser} className="mt-4 space-y-2"><input type="hidden" name="id" value={t.participation[0].id}/><p className="text-sm text-muted-foreground">Save your details before creating your fundraiser. Existing legacy fundraisers may require staff review.</p><Button type="submit">Create fundraiser</Button></form>}</>}</SectionCard>)}</ReviewPage>;
}
