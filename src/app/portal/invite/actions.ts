'use server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { portalData } from '@/lib/phase2/portal-data';
import { createRecord, listAllRecords, updateRecord } from '@/lib/airtable';
import { links, str } from '@/lib/phase2/project-data';
import { createHash, randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
const active=(f:Record<string,unknown>,today:string)=>str(f['Access Status']).toLowerCase()==='approved'&&!!str(f['Start Date'])&&str(f['Start Date'])<=today&&(!str(f['End Date'])||str(f['End Date'])>today);
async function locked<T>(fn:()=>Promise<T>):Promise<T>{return prisma.$transaction(async tx=>{const key='fundraise:recruitment-review:v1';await tx.$executeRaw`INSERT INTO "FundraiseRegistrationLock" ("key","updatedAt") VALUES (${key},NOW()) ON CONFLICT ("key") DO NOTHING`;await tx.$queryRaw`SELECT "key" FROM "FundraiseRegistrationLock" WHERE "key"=${key} FOR UPDATE`;return fn();},{timeout:120000,maxWait:10000});}
export async function inviteCaptain(form:FormData){
 const teamId=String(form.get('team')||'');const email=String(form.get('email')||'').trim().toLowerCase();const name=String(form.get('name')||'').trim();
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||email.length>254||!name||name.length>120)throw new Error('Invalid invitation');
 const token=randomBytes(32).toString('hex');
 await locked(async()=>{
 const team=(await portalData()).find(t=>t.id===teamId&&t.editable&&t.participation.length===1);if(!team)throw new Error('Invitation unavailable');
 const [people,terms]=await Promise.all(['Captains','Captains History'].map(t=>listAllRecords<Record<string,unknown>>(t)));const today=new Date().toISOString().slice(0,10);
 const ids=new Set(terms.filter(t=>links(t.fields.Team).includes(teamId)&&active(t.fields,today)).flatMap(t=>links(t.fields.Captain)));if(ids.size>=5)throw new Error('Captain limit reached');
 const matches=people.filter(p=>str(p.fields.Email).trim().toLowerCase()===email||str(p.fields['Identity Key'])==='email:'+email);if(matches.length>1||matches.some(p=>str(p.fields.Email).trim().toLowerCase()!==email))throw new Error('Identity requires review');
 const person=matches[0]||await createRecord('Captains',{Name:name,Email:email,'Identity Key':'email:'+email});if(ids.has(person.id))throw new Error('Already a captain');
 await createRecord('Captains History',{Key:'invite:'+digest(token),Captain:[person.id],Team:[teamId],Participation:[team.participation[0].id],'Access Status':'unverified',Evidence:JSON.stringify({expires:Date.now()+7*86400000,issuer:(await auth())?.user?.email})});
 });redirect('/portal/invite?token='+token);
}
export async function acceptCaptain(form:FormData){
 const token=String(form.get('token')||'');const email=(await auth())?.user?.email?.trim().toLowerCase();if(!email||!/^[a-f0-9]{64}$/.test(token))throw new Error('Invalid invitation');
 await locked(async()=>{
 const [people,terms,history]=await Promise.all(['Captains','Captains History','Teams History'].map(t=>listAllRecords<Record<string,unknown>>(t)));const matches=terms.filter(t=>str(t.fields.Key)==='invite:'+digest(token));if(matches.length!==1)throw new Error('Invitation unavailable');const term=matches[0];const f=term.fields;const [team]=links(f.Team);const [person]=links(f.Captain);const [participation]=links(f.Participation);const today=new Date().toISOString().slice(0,10);
 if(!team||!person||!people.some(p=>p.id===person&&str(p.fields.Email).trim().toLowerCase()===email))throw new Error('Sign in with the invited email');
 if(active(f,today))return;
 if(str(f['Access Status']).toLowerCase()!=='unverified'||!history.some(h=>h.id===participation&&links(h.fields.Team).includes(team)))throw new Error('Invitation unavailable');
 const evidence=JSON.parse(str(f.Evidence));if(!Number.isFinite(evidence.expires)||evidence.expires<Date.now())throw new Error('Invitation expired');
 const ids=new Set(terms.filter(t=>links(t.fields.Team).includes(team)&&active(t.fields,today)).flatMap(t=>links(t.fields.Captain)));if(ids.size>=5&&!ids.has(person))throw new Error('Captain limit reached');
 if(!ids.has(person))await updateRecord('Captains History',term.id,{'Access Status':'approved','Start Date':today});
 });revalidatePath('/portal/team');redirect('/portal/team');
}
