import { createHmac, timingSafeEqual } from "node:crypto";

/** What a club filled in on omelora.org. It rides in the link we email, so nothing is saved until they open it. */
export type PendingSignUp = {
  projectId: string;
  email: string;
  name: string;
  /** One of: the code from their club's link, a club from our list, or a new club. */
  code?: string;
  teamId?: string;
  clubName?: string;
  clubLocation?: string;
  instagram?: string;
  idea?: string;
  method?: string;
  goal?: string;
  eventDate?: string;
};

const DAY = 24 * 60 * 60 * 1000;

function sign(body: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is missing");
  return createHmac("sha256", secret).update("club-sign-up:" + body).digest("base64url");
}

export function packSignUp(signUp: PendingSignUp, now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ ...signUp, expires: now + DAY })).toString("base64url");
  return `${body}.${sign(body)}`;
}

/** The sign-up in a link, or null if the link was changed or is more than a day old. */
export function openSignUp(token: unknown, now = Date.now()): PendingSignUp | null {
  if (typeof token !== "string" || token.length > 4000) return null;
  const [body, signature, extra] = token.split(".");
  if (!body || !signature || extra !== undefined) return null;
  const [given, expected] = [Buffer.from(signature), Buffer.from(sign(body))];
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const { expires, ...signUp } = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as PendingSignUp & { expires: number };
  return expires > now ? signUp : null;
}
