import { notFound } from 'next/navigation';
import { projectRecords,str,links } from '@/lib/phase2/project-data';
export default async function Join({params}:{params:Promise<{token:string}>}){
 const {token}=await params;if(!/^[a-f0-9]{64}$/.test(token))notFound();
 const rows=(await projectRecords('Recruitments')).filter(r=>str(r.fields.Key).startsWith('phase2:')&&str(r.fields['Referral Token'])===token&&links(r.fields['Liaison Term']).length===1);
 if(rows.length!==1)notFound();
 return <main className="mx-auto max-w-xl space-y-5 p-8"><h1 className="text-2xl font-semibold">Let’s get your club fundraising!</h1><p>Find your club, tell us about your fundraiser, and meet the Omelora team once your registration is confirmed.</p><a className="underline" href={'/register?ref='+token}>Let’s get started</a><p>Already registered? <a className="underline" href="/signin">Sign in</a></p></main>;
}
