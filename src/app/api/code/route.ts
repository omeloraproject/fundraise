import { NextResponse } from "next/server";
import { checkCode, safeNext, codeSignInPath } from "@/lib/fundraise/sign-in-code";
import { SITE } from "@/lib/fundraise/club-links";

export const dynamic = "force-dynamic";

/** POST { email, code, next }  Says if a sign-in code is right, and where to go to use it. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase().slice(0, 200) : "";
  const code = typeof body?.code === "string" ? body.code.replace(/\D/g, "") : "";
  if (!email || code.length !== 6) return NextResponse.json({ error: "Enter the 6-digit code from your email." }, { status: 400 });
  try {
    const answer = await checkCode(email, code);
    if (answer === "locked") return NextResponse.json({ error: "Too many tries. Wait an hour, then ask for a new code." }, { status: 429 });
    if (answer === "wrong") return NextResponse.json({ error: "That code isn't right. Use the newest one we sent you." }, { status: 400 });
    const path = codeSignInPath(email, code, safeNext(body?.next));
    return NextResponse.json({ path, url: (process.env.AUTH_URL ?? SITE).replace(/\/(api\/auth\/?)?$/, "") + path });
  } catch (error) {
    console.error("Couldn't check a sign-in code", error);
    return NextResponse.json({ error: "We couldn't check your code. Try again in a minute." }, { status: 502 });
  }
}
