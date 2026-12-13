'use server';
import { portalData } from '@/lib/phase2/portal-data';
import { prisma } from '@/lib/prisma';
import { links } from '@/lib/phase2/project-data';
import { listAllRecords, updateRecord } from '@/lib/airtable';
import { revalidatePath } from 'next/cache';
export async function saveFundraiser(form: FormData) {
  const id = String(form.get('id') || '');
  await prisma.$transaction(async tx => {
  const lock='fundraise:recruitment-review:v1';
  await tx.$executeRaw`INSERT INTO "FundraiseRegistrationLock" ("key","updatedAt") VALUES (${lock},NOW()) ON CONFLICT ("key") DO NOTHING`;
  await tx.$queryRaw`SELECT "key" FROM "FundraiseRegistrationLock" WHERE "key"=${lock} FOR UPDATE`;
  const team = (await portalData()).find(t=>t.editable&&t.participation.length===1&&t.participation[0].id===id);
  if (!team) throw new Error('Fundraiser access denied');
  const idea = String(form.get('idea')||'').trim();
  const method = String(form.get('method')||'');
  const goal = String(form.get('goal')||'');
  const date = String(form.get('date')||'');
  const cents = Math.round(Number(goal)*100);
  if (!idea || idea.length>2000 || !['donation','ticketed-event','product-sale','offline','hybrid'].includes(method) || !/^\d+(\.\d{1,2})?$/.test(goal) || !Number.isSafeInteger(cents) || cents>100000000 || (date && (!/^2027-(01|02)-\d{2}$/.test(date)||date<'2027-01-01'||date>'2027-02-28'||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))) throw new Error('Invalid fundraiser details');
  const rows=(await listAllRecords<Record<string,unknown>>('Team Fundraisers')).filter(r=>links(r.fields['Teams History']).includes(id));
  if(rows.length>1 || rows.some(r=>links(r.fields['Teams History']).length!==1 || links(r.fields['Linked Team']).length!==1 || !links(r.fields['Linked Team']).includes(team.id) || JSON.stringify(links(r.fields['Linked Project']))!==JSON.stringify(links(team.participation[0].fields.Project)))) throw new Error('Fundraiser links require reconciliation');
  await updateRecord('Teams History',id,{'Fundraiser Idea':idea,'Fundraiser Type':method,'Goal Cents':cents,'Event Date':date||null});
  if(rows[0]) await updateRecord('Team Fundraisers',rows[0].id,{'Fundraiser Idea':idea,'Fundraiser Type':method,'Fundraising Goal':cents/100,'Fundraiser Date':date||null});
  },{timeout:60000});
  revalidatePath('/portal');
  revalidatePath('/portal/fundraiser');
}
