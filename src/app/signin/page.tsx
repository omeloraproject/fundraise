import { AuthCard, Button, Input } from "@omelora/sunrise";
import { signIn } from '@/auth';
export default function SignIn() {
  async function submit(formData: FormData) {
    'use server';
    const email = String(formData.get('email') || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Enter a valid email address');
    await signIn('email', { email, redirectTo: '/workspace' });
  }
  return (
    <AuthCard
      title="Sign in to Omelora Fundraise"
      footer={
        <>
          Register your club to start fundraising.
          <br />
          <a href="/teams/register" className="font-medium text-primary underline underline-offset-2">
            Register here
          </a>
        </>
      }
    >
      <form action={submit} className="flex flex-col gap-5">
        <Input
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
        <Button type="submit" variant="primary" size="lg" className="w-full font-semibold shadow-sm">
          Continue
        </Button>
      </form>
    </AuthCard>
  );
}
