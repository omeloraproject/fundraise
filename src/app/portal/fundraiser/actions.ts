'use server';
import { portalData } from '@/lib/phase2/portal-data';
import { updateRecord } from '@/lib/airtable';
import { revalidatePath } from 'next/cache';
export async function saveFundraiser(form: FormData) {
  const id = String(form.get('id') || '');
  const team = (await portalData()).find(t=>t.editable&&t.participation.length===1&&t.participation[0].id===id);
  if (!team) throw new Error('Fundraiser access denied');
  const idea = String(form.get('idea')||'').trim();
  const method = String(form.get('method')||'');
  const goal = String(form.get('goal')||'');
  const date = String(form.get('date')||'');
  const cents = Math.round(Number(goal)*100);
  if (!idea || idea.length>2000 || !['donation','ticketed-event','product-sale','offline','hybrid'].includes(method) || !/^\d+(\.\d{1,2})?$/.test(goal) || !Number.isSafeInteger(cents) || cents>100000000 || (date && (!/^2027-(01|02)-\d{2}$/.test(date)||date<'2027-01-01'||date>'2027-02-28'||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))) throw new Error('Invalid fundraiser details');
  await updateRecord('Teams History',id,{'Fundraiser Idea':idea,'Fundraiser Type':method,'Goal Cents':cents,'Event Date':date||null});
  revalidatePath('/portal');
  revalidatePath('/portal/fundraiser');
}
