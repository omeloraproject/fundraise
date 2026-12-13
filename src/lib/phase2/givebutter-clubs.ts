import 'server-only';
import { getRecord } from '@/lib/airtable';
import { links, str, projectId } from './project-data';
// Configure one dedicated Givebutter campaign per fundraiser. Never infer attribution from donor identity.
export function clubCampaigns(): Record<string,{campaignId:string;url:string}> {
 const raw: unknown=JSON.parse(process.env.GIVEBUTTER_CLUB_CAMPAIGNS || '{}');
 if(!raw || typeof raw!=='object' || Array.isArray(raw)) throw new Error('Invalid club campaign configuration');
 const result: Record<string,{campaignId:string;url:string}>={};
 const seen=new Set<string>();
 for(const [id,v] of Object.entries(raw)) {
  if(!/^rec[a-zA-Z0-9]{14}$/.test(id)||!v||typeof v!=='object'||typeof v.campaignId!=='string'||!v.campaignId||typeof v.url!=='string') throw new Error('Invalid club campaign entry');
  const url=new URL(v.url);
  if(url.protocol!=='https:'||url.hostname!=='givebutter.com'||url.username||url.password||seen.has(v.campaignId)) throw new Error('Invalid or duplicate club campaign');
  seen.add(v.campaignId);result[id]={campaignId:v.campaignId,url:url.href};
 }
 return result;
}
export async function clubFundraiser(id:string) {
 if(!/^rec[a-zA-Z0-9]{14}$/.test(id))return null;
 const f=await getRecord<Record<string,unknown>>('Team Fundraisers',id);
 if(!f||!links(f.fields['Linked Project']).includes(projectId()))return null;
 const team=links(f.fields['Linked Team']), history=links(f.fields['Teams History']);
 if(team.length!==1||history.length!==1)return null;
 const p=await getRecord<Record<string,unknown>>('Teams History',history[0]);
 if(!p||!links(p.fields.Team).includes(team[0])||!links(p.fields.Project).includes(projectId())||str(p.fields.Stage)!=='Registered')return null;
 return {id,teamId:team[0],projectId:projectId(),name:str(f.fields.Name),goal:Number(p.fields['Goal Cents']||0)/100,idea:str(p.fields['Fundraiser Idea']),method:str(p.fields['Fundraiser Type']),checkout:clubCampaigns()[id]};
}
