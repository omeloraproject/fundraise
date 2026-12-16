import { createHash, randomInt, randomUUID } from "node:crypto";
import type { Adapter } from "next-auth/adapters";
import { prisma } from "@/lib/prisma";

/**
 * People sign in with a 6-digit code from their email. These limits keep a short code safe to use:
 * an email address gets 10 tries and 5 codes an hour, and only its newest code works.
 * The counts are kept as extra rows in VerificationToken, which expire by themselves.
 */
const HOUR = 60 * 60 * 1000;
const MAX_TRIES = 10;
const MAX_CODES = 5;

const tries = (email: string) => "tries:" + email;
const codes = (email: string) => "codes:" + email;
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
/** Two people can get the same code, and tokens have to be unique, so the email is part of what we store. */
const stored = (email: string, token: string) => hash(`${email}:${token}`);
const normal = (email: string) => email.trim().toLowerCase();

export const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

/** Count one more, then say if that's still allowed. Counting first means many at once can't slip past. */
async function allow(key: string, max: number) {
  await prisma.verificationToken.deleteMany({ where: { identifier: key, expires: { lt: new Date() } } });
  await prisma.verificationToken.create({ data: { identifier: key, token: randomUUID(), expires: new Date(Date.now() + HOUR) } });
  return await prisma.verificationToken.count({ where: { identifier: key } }) <= max;
}

/** True if we can email this address another code now. */
export const canSendCode = (email: string) => allow(codes(normal(email)), MAX_CODES);

export type CodeCheck = "ok" | "wrong" | "locked";

/** Check a code without using it up, so the page can say if it's wrong. */
export async function checkCode(address: string, code: string): Promise<CodeCheck> {
  const email = normal(address);
  if (!await allow(tries(email), MAX_TRIES)) return "locked";
  // Auth.js stores codes hashed with its secret, and the adapter below adds the email.
  const token = stored(email, hash(code + process.env.AUTH_SECRET));
  const found = await prisma.verificationToken.findFirst({ where: { identifier: email, token, expires: { gt: new Date() } } });
  if (!found) return "wrong";
  await prisma.verificationToken.deleteMany({ where: { identifier: tries(email) } });
  return "ok";
}

/** The normal Prisma adapter, with the limits above. */
export function withCodes(adapter: Adapter): Adapter {
  return {
    ...adapter,
    async createVerificationToken(made) {
      await prisma.verificationToken.deleteMany({ where: { identifier: made.identifier } });
      await prisma.verificationToken.create({ data: { ...made, token: stored(made.identifier, made.token) } });
      return made;
    },
    async useVerificationToken({ identifier, token }) {
      if (!await allow(tries(identifier), MAX_TRIES)) return null;
      const where = { identifier, token: stored(identifier, token) };
      const found = await prisma.verificationToken.findFirst({ where });
      if (!found) return null;
      const used = await prisma.verificationToken.deleteMany({ where });
      if (!used.count) return null;
      await prisma.verificationToken.deleteMany({ where: { identifier: tries(identifier) } });
      return { identifier, token, expires: found.expires };
    },
  };
}

/** Only pages on this site. */
export const safeNext = (next: unknown) =>
  typeof next === "string" && next.length < 5000 && /^\/(?![/\\])/.test(next) && !/[\s\\]/.test(next) ? next : "/workspace";

/** Where the browser goes to use a code: it signs them in, then opens `next`. */
export const codeSignInPath = (email: string, code: string, next: string) =>
  "/api/auth/callback/email?" + new URLSearchParams({ callbackUrl: safeNext(next), token: code, email: normal(email) });
