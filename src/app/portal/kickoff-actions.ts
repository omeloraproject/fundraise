'use server';
import { portalData } from '@/lib/fundraise/portal-data';
import { updateRecord } from '@/lib/airtable';
import { today } from '@/lib/fundraise/project-data';
import { revalidatePath } from 'next/cache';
export async function saveKickoff(form: FormData) {
 const id=String(form.get('id')||'');
 const team=(await portalData({ fresh: true })).find(t=>t.editable&&t.participation.length===1&&t.participation[0].id===id);
 if(!team||team.participation[0].fields['Meeting Completed']) throw new Error('Kickoff update unavailable');
 await updateRecord('Teams History',id,{'Meeting Scheduled':form.get('scheduled')==='on'?today():null});
 revalidatePath('/dashboard');
}
