'use server';
import { randomBytes } from 'node:crypto';
import { requireFundraiseAdmin } from '@/lib/phase2/admin';
import { projectRecords, links, str } from '@/lib/phase2/project-data';
import { updateRecord } from '@/lib/airtable';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
export async function issueReferral(form:FormData){
 await requireFundraiseAdmin();
 const id=String(form.get('id')||'');
 await prisma.$transaction(async tx=>{
 const key='fundraise:referrals:v1';
 await tx.$executeRaw`INSERT INTO "FundraiseRegistrationLock" ("key","updatedAt") VALUES (${key},NOW()) ON CONFLICT ("key") DO NOTHING`;
 await tx.$queryRaw`SELECT "key" FROM "FundraiseRegistrationLock" WHERE "key"=${key} FOR UPDATE`;
 const row=(await projectRecords('Recruitments')).find(r=>r.id===id&&str(r.fields.Key).startsWith('phase2:')&&links(r.fields['Liaison Term']).length===1);
 if(!row)throw new Error('Invalid prospect');
 if(!str(row.fields['Referral Token']))await updateRecord('Recruitments',id,{'Referral Token':randomBytes(32).toString('hex')});
 },{timeout:30000});
 revalidatePath('/admin/liaisons');
}
