import 'server-only';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { accessibleTeams } from './access';
import { listAllRecords } from '@/lib/airtable';
import { links, str, projectId } from './project-data';
export async function portalData() {
  const email = (await auth())?.user?.email?.trim().toLowerCase();
  if (!email) redirect('/signin');
  const ids = await accessibleTeams(email);
  if (!ids.length) redirect('/workspace');
  const [teams, history, captains, terms, fundraisers, donations] = await Promise.all(['Teams','Teams History','Captains','Captains History','Team Fundraisers','Donations'].map(t => listAllRecords<Record<string, unknown>>(t)));
  const today = new Date().toISOString().slice(0,10);
  const own = captains.filter(c => str(c.fields.Email).trim().toLowerCase() === email).map(c=>c.id);
  const editable = ids.filter(id => terms.some(t => links(t.fields.Team).includes(id) && links(t.fields.Captain).some(c=>own.includes(c)) && str(t.fields['Access Status']).toLowerCase()==='approved' && !!str(t.fields['Start Date']) && str(t.fields['Start Date'])<=today && (!str(t.fields['End Date']) || str(t.fields['End Date'])>today)));
  return teams.filter(t=>ids.includes(t.id)).map(t=>{
    const participation = history.filter(h=>links(h.fields.Team).includes(t.id)&&links(h.fields.Project).includes(projectId()));
    const fundraiserIds = fundraisers.filter(f=>links(f.fields['Linked Team']).includes(t.id)&&links(f.fields['Linked Project']).includes(projectId())).map(f=>f.id);
    const counts=new Map<string,number>(); for(const d of donations){const id=str(d.fields['Givebutter Transaction ID']);if(id)counts.set(id,(counts.get(id)||0)+1);}
    const verified = donations.filter(d=>d.fields.Status==='Verified'&&links(d.fields['Linked Team Project']).length===1&&(!str(d.fields['Givebutter Transaction ID'])||counts.get(str(d.fields['Givebutter Transaction ID']))===1)&&links(d.fields['Linked Project']).includes(projectId())&&links(d.fields['Linked Team Project']).some(id=>fundraiserIds.includes(id))).reduce((sum,d)=>sum+(typeof d.fields.Value==='number'?d.fields.Value:0),0);
    return {id:t.id,name:str(t.fields['Team Name']),participation,editable:editable.includes(t.id),verified};
  });
}
