'use server';
import { prisma } from '@/lib/prisma';
import { portalData } from '@/lib/phase2/portal-data';
import { createRecord, listAllRecords } from '@/lib/airtable';
import { links, str, projectId } from '@/lib/phase2/project-data';
import { revalidatePath } from 'next/cache';
export async function createFundraiser(form: FormData) {
 const id=String(form.get('id')||'');
 await prisma.$transaction(async tx=>{
 const key='fundraise:recruitment-review:v1';
 await tx.$executeRaw`INSERT INTO "FundraiseRegistrationLock" ("key","updatedAt") VALUES (${key},NOW()) ON CONFLICT ("key") DO NOTHING`;
 await tx.$queryRaw`SELECT "key" FROM "FundraiseRegistrationLock" WHERE "key"=${key} FOR UPDATE`;
 const team=(await portalData()).find(t=>t.editable&&t.participation.length===1&&t.participation[0].id===id);
 if(!team)throw new Error('Campaign participation required');
 const p=team.participation[0].fields;
 const rows=await listAllRecords<Record<string,unknown>>('Team Fundraisers');
 const existing=rows.filter(r=>links(r.fields['Teams History']).includes(id)||(links(r.fields['Linked Team']).includes(team.id)&&links(r.fields['Linked Project']).includes(projectId())));
 if(existing.length>1)throw new Error('Duplicate fundraisers require staff review');
 if(existing.length===1){if(!links(existing[0].fields['Teams History']).includes(id))throw new Error('Existing fundraiser requires staff reconciliation');return;}
 const idea=str(p['Fundraiser Idea']).trim(),method=str(p['Fundraiser Type']),goal=Number(p['Goal Cents']||0),date=str(p['Event Date']);
 if(!idea||idea.length>2000||!['donation','ticketed-event','product-sale','offline','hybrid'].includes(method)||!Number.isSafeInteger(goal)||goal<0||goal>100000000)throw new Error('Save valid fundraiser details first');
 if(date&&(!/^2027-(01|02)-\d{2}$/.test(date)||date<'2027-01-01'||date>'2027-02-28'||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))throw new Error('Invalid event date');
 await createRecord('Team Fundraisers',{Name:team.name+' Computer Lab fundraiser','Linked Team':[team.id],'Linked Project':[projectId()],'Teams History':[id],'Fundraising Goal':goal/100,'Fundraiser Idea':idea,'Fundraiser Type':method,...(date?{'Fundraiser Date':date}:{})});
 },{timeout:120000,maxWait:10000});
 revalidatePath('/portal');revalidatePath('/portal/fundraiser');
}
