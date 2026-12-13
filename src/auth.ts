import NextAuth from 'next-auth';
import Resend from 'next-auth/providers/resend';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { Resend as Mailer } from 'resend';
import { prisma } from '@/lib/prisma';
import { accessibleTeams } from '@/lib/phase2/access';

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: 'jwt' },
  pages: { signIn: '/signin' },
  trustHost: true,
  providers: [Resend({ id: 'email', apiKey: process.env.RESEND_API_KEY, from: 'Omelora <team@omelora.org>',
    async sendVerificationRequest({ identifier, url }) {
      if (!process.env.RESEND_API_KEY) throw new Error('Email delivery is not configured');
      const result = await new Mailer(process.env.RESEND_API_KEY).emails.send({
        from: 'Omelora <team@omelora.org>', to: identifier, subject: 'Sign in to Omelora Fundraise',
        html: `<p>Use this link to sign in to Omelora Fundraise:</p><p><a href="${url}">Sign in</a></p><p>This link expires in 24 hours. If you did not request it, ignore this email.</p>`,
      });
      if (result.error) throw result.error;
    },
  })],
  callbacks: {
    async signIn({ user, email }) {
      if (email?.verificationRequest) return true;
      if (!user.email) return false;
      return (await accessibleTeams(user.email)).length > 0;
    },
  },
});
