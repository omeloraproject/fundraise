import type { ReactNode } from 'react';
import { AuthCard, Button, buttonClasses } from '@omelora/sunrise';
import Link from 'next/link';
import { auth, signOut } from '@/auth';
import { MagicLinkCard } from '@/components/MagicLinkCard';
import { acceptCaptain } from '@/app/portal/invite/actions';
import { findInvite } from '@/lib/phase2/invites';

const Text = ({ children }: { children: ReactNode }) => <p className="text-center text-sm leading-relaxed text-muted-foreground">{children}</p>;

export default async function Accept({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const invite = token && /^[a-f0-9]{64}$/.test(token) ? await findInvite(token) : null;
  if (!token || !invite || (invite.expired && !invite.joined)) {
    return <AuthCard title="This invite link doesn't work"><Text>It may be more than a week old. Ask your club&apos;s captain to send you a new one.</Text></AuthCard>;
  }

  const here = '/accept-captain?token=' + token;
  const email = (await auth())?.user?.email?.trim().toLowerCase();
  const title = `Join ${invite.club}`;
  if (!email) return <MagicLinkCard title={title} callbackUrl={here} hint={`${invite.from || 'Your captain'} invited you to help run the club's fundraiser. Use the email they invited.`} />;

  if (email !== invite.email) {
    return (
      <AuthCard title={title}>
        <Text>This invite is for a different email. You&apos;re signed in as <span className="font-medium text-foreground">{email}</span>.</Text>
        <form action={async () => { 'use server'; await signOut({ redirectTo: here }); }}>
          <Button type="submit" size="lg" className="w-full">Use a different email</Button>
        </form>
      </AuthCard>
    );
  }
  if (invite.joined) return <AuthCard title="You're already in"><Link href="/portal" className={buttonClasses({ size: 'lg', className: 'w-full' })}>Go to your club&apos;s home</Link></AuthCard>;

  return (
    <AuthCard title={title}>
      <form action={acceptCaptain} className="flex flex-col gap-5">
        <Text>{invite.from || 'Your captain'} invited you to help run the club&apos;s fundraiser. You&apos;re signed in as <span className="font-medium text-foreground">{email}</span>.</Text>
        <input type="hidden" name="token" value={token} />
        <Button type="submit" size="lg" className="w-full">Join</Button>
      </form>
    </AuthCard>
  );
}
