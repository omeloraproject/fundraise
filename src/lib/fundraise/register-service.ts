import 'server-only';
import { prisma } from '@/lib/prisma';
import { createRecord, getRecord, listAllRecords, escapeFormulaString } from '@/lib/airtable';
import { planRegistration, type Registration } from './registration';
import { participationKey, type CaptainTerm } from './domain';

const ids = (v: unknown): string[] => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
const str = (v: unknown): string => typeof v === 'string' ? v : '';
const findKey = async (table: string, key: string) => listAllRecords<Record<string, unknown>>(table,{ filterByFormula: `{Key}='${escapeFormulaString(key)}'` });

/** The caller's verified Auth.js email is passed in; never accept a client-supplied identity. */
export async function registerExistingTeam(input: Omit<Registration,'captainId'|'captainEmail'|'campaignId'> & { captainName: string }, verifiedEmail: string) {
  const email = verifiedEmail.trim().toLowerCase();
  const project = await getRecord<Record<string, unknown>>(
    'Projects',
    process.env.FUNDRAISE_PROJECT_ID || 'recK4yJnH8E1buTX6'
  );
  if (!project || project.fields['Registration Open'] !== true) {
    throw new Error('Project registration is closed');
  }
  const campaignId = project.id;
  const team=await getRecord<Record<string, unknown>>('Teams',input.teamId);
  if (!team || ['Rejected','Archived'].includes(str(team.fields.Status))) throw new Error('Team unavailable');
  const captains=await listAllRecords<Record<string, unknown>>('Captains',{filterByFormula:`LOWER({Email})='${escapeFormulaString(email)}'`});
  if (captains.length>1) throw new Error('Duplicate captain identity needs review');
  const key=participationKey(campaignId,input.teamId);
  return prisma.$transaction(async tx=>{
    await tx.$executeRaw`INSERT INTO "FundraiseRegistrationLock" ("key","updatedAt") VALUES (${key},NOW()) ON CONFLICT ("key") DO NOTHING`;
    await tx.$queryRaw`SELECT "key" FROM "FundraiseRegistrationLock" WHERE "key"=${key} FOR UPDATE`;
    let captain=captains[0];
    if (!captain) captain=await createRecord('Captains',{Name:input.captainName.trim(),Email:email,'Identity Key':`email:${email}`,'Review Status':'Registration pending approval'});
    const [participations,history]=await Promise.all([findKey('Teams History',key),listAllRecords<Record<string,unknown>>('Captains History')]);
    // Airtable linked-field formula behavior differs by base; recheck by linked IDs below.
    const scoped=history.filter(h=>ids(h.fields.Team).includes(input.teamId));
    const terms:CaptainTerm[]=scoped.flatMap(h=>ids(h.fields.Captain).map(captainId=>({captainId,teamId:input.teamId,email:captainId===captain.id?email:'',start:str(h.fields['Start Date'])||null,end:str(h.fields['End Date'])||null,access:str(h.fields['Access Status']).toLowerCase()==='approved'?'approved' as const:'unverified' as const})));
    const activeCaptainIds=new Set(scoped.filter(h=>!str(h.fields['End Date']) || str(h.fields['End Date'])>new Date().toISOString().slice(0,10)).flatMap(h=>ids(h.fields.Captain)));
    if(!activeCaptainIds.has(captain.id) && activeCaptainIds.size>=5) throw new Error('This team already has five captains');
    const decision=planRegistration({...input,campaignId,captainId:captain.id,captainEmail:email},participations.map(p=>({key:str(p.fields.Key),id:p.id,campaignId:ids(p.fields.Project)[0]||'',teamId:ids(p.fields.Team)[0]||''})),terms,new Date().toISOString().slice(0,10));
    let participation=participations[0];
    if(!participation) participation=await createRecord('Teams History',{Key:key,Team:[input.teamId],Project:[campaignId],Stage:'Registered','Fundraiser Type':decision.fundraiser.method,'Fundraiser Idea':decision.fundraiser.idea,'Event Date':decision.fundraiser.eventDate||undefined,'Goal Cents':decision.fundraiser.goalCents,'Registered Date':new Date().toISOString().slice(0,10),'Review Status':'Pending approval'});
    const termKey=JSON.stringify([participation.id,captain.id]);
    if((await findKey('Captains History',termKey)).length===0)await createRecord('Captains History',{Key:termKey,Captain:[captain.id],Team:[input.teamId],Participation:[participation.id],'Start Date':new Date().toISOString().slice(0,10),'Access Status':'unverified',Evidence:'Registration pending team affiliation review'});
    await tx.fundraiseRegistrationLock.update({where:{key},data:{participationId:participation.id}});
    return {participationId:participation.id,status:'pending approval' as const};
  });
}
