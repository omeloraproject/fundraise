import Image from "next/image";
import { ReviewPage, PageHeader, SectionCard, SectionTitle } from '@omelora/sunrise';
import { portalData } from '@/lib/phase2/portal-data';
import { getRecord } from '@/lib/airtable';
import { projectId, str } from '@/lib/phase2/project-data';
function safeUrl(value: unknown) { try { const u=new URL(str(value)); return u.protocol==='https:'?u.href:''; } catch { return ''; } }
export default async function Resources(){
 await portalData();
 const project=await getRecord<Record<string,unknown>>('Projects',projectId());
 const f=project?.fields||{};
 const items=[['Project materials',safeUrl(f['Resources URL'])],['Book your kickoff meeting','about:blank'],['Join Instagram group chat',safeUrl(f['Group Chat URL'])],['Join office hours','https://meet.google.com/vrc-qcpk-coo']];
 return <ReviewPage><PageHeader title="Resources"/><SectionCard><SectionTitle>{str(f['Project Name'])||'Project resources'}</SectionTitle><p className="mt-2 whitespace-pre-wrap">{str(f.Summary)}</p><div className="mt-4 flex flex-col gap-3">{items.map(([label,url])=>url?<a key={label} className="underline" href={url}>{label}</a>:<p key={label}>{label}: coming soon</p>)}{projectId()==='recK4yJnH8E1buTX6'&&safeUrl(f['Group Chat URL'])&&<div className="space-y-2"><Image src="/images/computer-lab-qr.png" alt="Scan to join the Computer Lab Instagram group chat" width={240} height={240} className="h-auto max-w-full"/><p className="text-sm text-muted-foreground">Scan with your phone to join the group chat.</p></div>}<a className="underline" href="/portal/poster">Create a fundraiser poster</a><a className="underline" href="mailto:kyra@omelora.org">Contact Omelora</a></div></SectionCard></ReviewPage>;
}
