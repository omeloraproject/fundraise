import { redirect } from 'next/navigation';
import { listAllRecords } from '@/lib/airtable';
import GuidedRegistration from './guided-registration';
import { auth } from '@/auth';
import { submitRecruitment } from '@/lib/phase2/recruitment-service';

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const params = await searchParams;
  const referral = typeof params.ref === 'string' && /^[a-f0-9]{64}$/.test(params.ref) ? params.ref : '';
  const signin = '/signin?next=register' + (referral ? '&ref=' + referral : '');
  const session=await auth(); if(!session?.user?.email)redirect(signin);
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
    const session=await auth();if(!session?.user?.email)redirect(signin);
    await submitRecruitment(form, session.user.email, referral);
    redirect('/register/thanks');
  }
  return <GuidedRegistration clubs={clubs} email={session.user.email} submit={submit} />;
}
