import NextAuth from 'next-auth';
import Resend from 'next-auth/providers/resend';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { Resend as Mailer } from 'resend';
import { codeEmail, emailHtml, emailText } from '@/lib/magic-link-email';
import { prisma } from '@/lib/prisma';
import { canSendCode, newCode, withCodes } from '@/lib/fundraise/sign-in-code';

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: withCodes(PrismaAdapter(prisma)),
  session: { strategy: 'jwt' },
  pages: { signIn: '/signin', error: '/signin' },
  trustHost: true,
  providers: [Resend({ id: 'email', apiKey: process.env.RESEND_API_KEY, from: 'Omelora <team@omelora.org>',
    maxAge: 24 * 60 * 60,
    generateVerificationToken: newCode,
    async sendVerificationRequest({ identifier, url, token }) {
      if (!process.env.RESEND_API_KEY) throw new Error('Email delivery is not configured');
      const to = new URL(url);
      const back = new URL(to.searchParams.get('callbackUrl') || '/', to.origin);
      const next = back.pathname + back.search;
      const email = codeEmail(token, `${to.origin}/code#${new URLSearchParams({ email: identifier, code: token, next })}`, next.startsWith('/register/finish?'));
      const result = await new Mailer(process.env.RESEND_API_KEY).emails.send({
        from: 'Omelora <team@omelora.org>', to: identifier, subject: email.title,
        html: emailHtml(email), text: emailText(email),
      });
      if (result.error) throw result.error;
    },
  })],
  callbacks: {
    async signIn({ user, email }) {
      // Asking for a code. Say no if we've already sent a lot of them.
      if (email?.verificationRequest) return !!user.email && canSendCode(user.email);
      return !!user.email;
    },
  },
});
