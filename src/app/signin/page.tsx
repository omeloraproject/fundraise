import { signIn } from '@/auth';
export default function SignIn() {
  async function submit(formData: FormData) {
    'use server';
    const email = String(formData.get('email') || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Enter a valid email address');
    await signIn('email', { email, redirectTo: '/portal' });
  }
  return <main className="mx-auto max-w-md px-6 py-20"><h1 className="text-3xl font-semibold">Sign in to Fundraise</h1><p className="mt-3 text-muted-foreground">Captains and advisors use their own approved email address.</p><form action={submit} className="mt-8 space-y-4"><label className="block">Email<input name="email" type="email" required autoComplete="email" className="mt-2 w-full rounded border p-3" /></label><button className="rounded bg-primary px-5 py-3 text-primary-foreground">Send sign-in link</button></form></main>;
}
