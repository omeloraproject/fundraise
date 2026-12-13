import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { registerExistingTeam } from '@/lib/phase2/register-service';

export default async function RegisterPage() {
  const session=await auth(); if(!session?.user?.email)redirect('/signin');
  async function submit(form:FormData){
    'use server';
    const session=await auth();if(!session?.user?.email)redirect('/signin');
    const teamId=String(form.get('teamId')||'');
    const result=await registerExistingTeam({teamId,captainName:String(form.get('name')||''),idea:String(form.get('idea')||''),method:String(form.get('method')||''),goalCents:Math.round(Number(form.get('goal')||0)*100),eventDate:String(form.get('eventDate')||'')||null},session.user.email);
    redirect(`/teams/register/thanks?participation=${encodeURIComponent(result.participationId)}`);
  }
  return <main className="mx-auto max-w-xl px-6 py-12"><h1 className="text-3xl font-semibold">Register your team</h1><p className="mt-3">Computer Lab campaign · January 1–February 28, 2027</p><p className="mt-2 text-sm">Use your own verified email. Team affiliation is reviewed before workspace access begins.</p><form action={submit} className="mt-8 space-y-5"><label className="block">Existing team ID<input name="teamId" required pattern="rec[A-Za-z0-9]{14}" className="mt-2 w-full rounded border p-3" /></label><label className="block">Your full name<input name="name" required maxLength={120} className="mt-2 w-full rounded border p-3" /></label><label className="block">Fundraiser idea<textarea name="idea" required maxLength={2000} className="mt-2 w-full rounded border p-3" /></label><label className="block">Fundraiser method<select name="method" className="mt-2 w-full rounded border p-3"><option value="donation">Direct donations</option><option value="ticketed-event">Ticketed event</option><option value="product-sale">Product sale</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option></select></label><label className="block">Goal (USD)<input name="goal" type="number" min="0" step="0.01" className="mt-2 w-full rounded border p-3" /></label><label className="block">Event date, if relevant<input name="eventDate" type="date" min="2027-01-01" max="2027-02-28" className="mt-2 w-full rounded border p-3" /></label><button className="rounded bg-primary px-5 py-3 text-primary-foreground">Submit registration</button></form></main>;
}
