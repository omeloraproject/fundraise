import NextAuth from 'next-auth';
import Resend from 'next-auth/providers/resend';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { Resend as Mailer } from 'resend';
import { MAGIC_LINK_SUBJECT, emailHtml, emailText, magicLinkEmail } from '@/lib/magic-link-email';
import { prisma } from '@/lib/prisma';

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: 'jwt' },
  pages: { signIn: '/signin', error: '/signin' },
  trustHost: true,
  providers: [Resend({ id: 'email', apiKey: process.env.RESEND_API_KEY, from: 'Omelora <team@omelora.org>',
    maxAge: 24 * 60 * 60,
    async sendVerificationRequest({ identifier, url }) {
      if (!process.env.RESEND_API_KEY) throw new Error('Email delivery is not configured');
      const email = magicLinkEmail(url);
      const result = await new Mailer(process.env.RESEND_API_KEY).emails.send({
        from: 'Omelora <team@omelora.org>', to: identifier, subject: MAGIC_LINK_SUBJECT,
        html: emailHtml(email), text: emailText(email),
      });
      if (result.error) throw result.error;
    },
  })],
  callbacks: {
    async signIn({ user, email }) {
      if (email?.verificationRequest) return true;
      return !!user.email;
    },
  },
});
