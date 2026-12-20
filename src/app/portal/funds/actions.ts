'use server';
import { portalData } from '@/lib/fundraise/portal-data';
import { updateRecord } from '@/lib/airtable';
import { revalidatePath } from 'next/cache';
export async function reportFunds(form:FormData){
 const id=String(form.get('id')||''), amount=String(form.get('amount')||'');
 const team=(await portalData({ fresh: true })).find(t=>t.editable&&t.participation.length===1&&t.participation[0].id===id);
 if(!team)throw new Error('Access denied');
 const cents=Math.round(Number(amount)*100);
 if(!/^\d+(\.\d{1,2})?$/.test(amount)||!Number.isSafeInteger(cents)||cents<0||cents>100000000)throw new Error('Invalid amount');
 if(team.participation[0].fields['Funds Submitted'])throw new Error('Contact staff to amend a submitted report');
 await updateRecord('Teams History',id,{'Reported Cents':cents});
 revalidatePath('/portal/funds');revalidatePath('/dashboard');
}
