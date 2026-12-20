'use server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { portalData } from '@/lib/fundraise/portal-data';
import { createRecord, listAllRecords, updateRecord } from '@/lib/airtable';
import { links, str } from '@/lib/fundraise/project-data';
import { digest, inviteDetails, inviteToken } from '@/lib/fundraise/invites';
import { randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
const active=(f:Record<string,unknown>,today:string)=>str(f['Access Status']).toLowerCase()==='approved'&&!!str(f['Start Date'])&&str(f['Start Date'])<=today&&(!str(f['End Date'])||str(f['End Date'])>today);
async function locked<T>(fn:()=>Promise<T>):Promise<T>{return prisma.$transaction(async tx=>{const key='fundraise:recruitment-review:v1';await tx.$executeRaw`INSERT INTO "FundraiseRegistrationLock" ("key","updatedAt") VALUES (${key},NOW()) ON CONFLICT ("key") DO NOTHING`;await tx.$queryRaw`SELECT "key" FROM "FundraiseRegistrationLock" WHERE "key"=${key} FOR UPDATE`;return fn();},{timeout:120000,maxWait:10000});}
type Invited = { ok: boolean; message: string; path?: string };
const no = (message: string): Invited => ({ ok: false, message });

/** Make a link for a new captain, or give back the one they already have. */
export async function inviteCaptain(form: FormData): Promise<Invited> {
  const text = (name: string) => String(form.get(name) ?? '').trim();
  const [teamId, name, email] = [text('team'), text('name'), text('email').toLowerCase()];
  if (!name || name.length > 120) return no('Enter their name.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return no('Check their email address.');
  try {
    return await locked(async () => {
      const team = (await portalData({ fresh: true })).find(t => t.id === teamId && t.editable && t.participation.length === 1);
      if (!team) return no("You can't invite people for this club.");
      const [people, terms] = await Promise.all(['Captains', 'Captains History'].map(t => listAllRecords<Record<string, unknown>>(t)));
      const today = new Date().toISOString().slice(0, 10);
      const ids = new Set(terms.filter(t => links(t.fields.Team).includes(teamId) && active(t.fields, today)).flatMap(t => links(t.fields.Captain)));

      const matches = people.filter(p => str(p.fields.Email).trim().toLowerCase() === email || str(p.fields['Identity Key']) === 'email:' + email);
      if (matches.length > 1 || matches.some(p => str(p.fields.Email).trim().toLowerCase() !== email)) return no("We can't invite that email right now. Email us and we'll help.");
      const known = matches[0];
      if (known && ids.has(known.id)) return no(`${str(known.fields.Name) || name} is already a captain.`);
      if (ids.size >= 5) return no('Your club already has five captains.');

      const waiting = known && terms.map(t => ({ t, saved: inviteDetails(t.fields.Evidence) })).find(({ t, saved }) =>
        str(t.fields.Key).startsWith('invite:') && links(t.fields.Captain).includes(known.id) && links(t.fields.Team).includes(teamId) &&
        str(t.fields['Access Status']).toLowerCase() === 'unverified' && saved.nonce && saved.expires > Date.now());
      const nonce = waiting?.saved.nonce ?? randomBytes(16).toString('hex');
      if (!waiting) {
        const person = known ?? await createRecord('Captains', { Name: name, Email: email, 'Identity Key': 'email:' + email });
        await createRecord('Captains History', {
          Key: 'invite:' + digest(inviteToken(nonce)), Captain: [person.id], Team: [teamId], Participation: [team.participation[0].id], 'Access Status': 'unverified',
          Evidence: JSON.stringify({ expires: Date.now() + 7 * 86400000, nonce, issuer: (await auth())?.user?.email }),
        });
      }
      return { ok: true, message: `Now send this link to ${name}. We didn't email it.`, path: '/accept-captain?token=' + inviteToken(nonce) };
    });
  } catch (error) {
    console.error("Couldn't make an invite", error);
    return no("Couldn't make the link. Try again in a minute.");
  }
}

export async function acceptCaptain(form:FormData){
 const token=String(form.get('token')||'');const email=(await auth())?.user?.email?.trim().toLowerCase();if(!email||!/^[a-f0-9]{64}$/.test(token))throw new Error('Invalid invitation');
 await locked(async()=>{
 const [people,terms,history]=await Promise.all(['Captains','Captains History','Teams History'].map(t=>listAllRecords<Record<string,unknown>>(t)));const matches=terms.filter(t=>str(t.fields.Key)==='invite:'+digest(token));if(matches.length!==1)throw new Error('Invitation unavailable');const term=matches[0];const f=term.fields;const [team]=links(f.Team);const [person]=links(f.Captain);const [participation]=links(f.Participation);const today=new Date().toISOString().slice(0,10);
 if(!team||!person||!people.some(p=>p.id===person&&str(p.fields.Email).trim().toLowerCase()===email))throw new Error('Sign in with the invited email');
 if(active(f,today))return;
 if(str(f['Access Status']).toLowerCase()!=='unverified'||!history.some(h=>h.id===participation&&links(h.fields.Team).includes(team)))throw new Error('Invitation unavailable');
 if(inviteDetails(f.Evidence).expires<Date.now())throw new Error('Invitation expired');
 const ids=new Set(terms.filter(t=>links(t.fields.Team).includes(team)&&active(t.fields,today)).flatMap(t=>links(t.fields.Captain)));if(ids.size>=5&&!ids.has(person))throw new Error('Captain limit reached');
 if(!ids.has(person))await updateRecord('Captains History',term.id,{'Access Status':'approved','Start Date':today});
 });redirect('/dashboard');
}
