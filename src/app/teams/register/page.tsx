import { redirect } from 'next/navigation';
import { listAllRecords } from '@/lib/airtable';
import ClubPicker from './club-picker';
import { auth } from '@/auth';
import { submitRecruitment } from '@/lib/phase2/recruitment-service';

export default async function RegisterPage() {
  const session=await auth(); if(!session?.user?.email)redirect('/signin');
  const records = await listAllRecords<Record<string, unknown>>('Teams');
  const clubs = records
    .filter(r => !['Rejected', 'Archived'].includes(String(r.fields.Status)))
    .map(r => ({
      id: r.id,
      name: String(r.fields['Team Name'] || ''),
      location: [r.fields.City, r.fields.State]
        .filter(Boolean).join(', '),
    }))
    .filter(c => c.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  async function submit(form:FormData){
    'use server';
    const session=await auth();if(!session?.user?.email)redirect('/signin');
    await submitRecruitment(form, session.user.email);
    redirect('/teams/register/thanks');
  }
  return <main className="mx-auto max-w-xl px-6 py-12"><h1 className="text-3xl font-semibold">Register your team</h1><p className="mt-3">Computer Lab project · January 1–February 28, 2027</p><p className="mt-2 text-sm">Use your own verified email. Team affiliation is reviewed before workspace access begins.</p><form action={submit} className="mt-8 space-y-5"><ClubPicker clubs={clubs} /><label className="block">Your full name<input name="name" required maxLength={120} className="mt-2 w-full rounded border p-3" /></label><label className="block">Fundraiser idea<textarea name="idea" required maxLength={2000} className="mt-2 w-full rounded border p-3" /></label><label className="block">Fundraiser method<select name="method" className="mt-2 w-full rounded border p-3"><option value="donation">Direct donations</option><option value="ticketed-event">Ticketed event</option><option value="product-sale">Product sale</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option></select></label><label className="block">Goal (USD)<input name="goal" type="number" min="0" step="0.01" className="mt-2 w-full rounded border p-3" /></label><label className="block">Event date, if relevant<input name="eventDate" type="date" min="2027-01-01" max="2027-02-28" className="mt-2 w-full rounded border p-3" /></label><button className="rounded bg-primary px-5 py-3 text-primary-foreground">Submit registration</button></form></main>;
}
