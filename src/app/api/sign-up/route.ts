import { NextResponse } from "next/server";
import { signIn } from "@/auth";
import { getClubOptions } from "@/lib/fundraise/admin-data";
import { clubFromLink } from "@/lib/fundraise/club-invite";
import { clubsAlreadyIn, signUpProject } from "@/lib/fundraise/signup-data";
import { packSignUp, type PendingSignUp } from "@/lib/fundraise/sign-up-token";

export const dynamic = "force-dynamic";

const TOO_MANY = "We already sent you a few codes. Check your email, or try again in an hour.";
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const text = (v: unknown, max: number) => typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "";
const no = (error: string, status = 400) => NextResponse.json({ error }, { status });

/**
 * The sign-up form on each project page of omelora.org.
 * Checks the answers, then emails a code. Entering it signs the person in and finishes the sign-up (/register/finish).
 * Nothing is saved until they enter it, so a wrong or made-up email never adds a club.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return no("Invalid request");
  // Bots fill this hidden box. Answer as if it worked and send nothing.
  if (text(body.website, 100)) return NextResponse.json({ ok: true });

  const signUp: PendingSignUp = {
    projectId: text(body.projectId, 40),
    email: text(body.email, 200).toLowerCase(),
    name: text(body.name, 120),
    instagram: text(body.instagram, 60).replace(/^.*instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, ""),
  };
  const [code, teamId, clubName, clubLocation] = [text(body.code, 20), text(body.teamId, 40), text(body.clubName, 200), text(body.clubLocation, 200)];
  if (!signUp.name) return no("Tell us your name.");
  if (!EMAIL.test(signUp.email)) return no("Enter a valid email address.");
  if (signUp.instagram && !/^[a-z0-9._]{1,30}$/i.test(signUp.instagram)) return no("Check your club's Instagram username, or leave it empty.");

  try {
    const [project, taken] = await Promise.all([signUpProject(), clubsAlreadyIn()]);
    if (!project.open || signUp.projectId !== project.id) return no("Sign-ups for this project aren't open right now.", 409);

    if (code) {
      const club = await clubFromLink(code);
      if (!club || club.projectId !== project.id) return no("That sign-up link doesn't work anymore. Pick your club from the list.");
      if (taken.has(club.teamId)) return no("Your club is already in. Ask its captain to send you an invite.", 409);
      signUp.code = code;
    } else if (teamId) {
      if (!(await getClubOptions()).some(c => c.id === teamId)) return no("Pick your club from the list, or add it.");
      if (taken.has(teamId)) return no("Your club is already in. Ask its captain to send you an invite.", 409);
      signUp.teamId = teamId;
    } else {
      if (!clubName || !clubLocation) return no("Tell us your club's name and its city and state.");
      signUp.clubName = clubName;
      signUp.clubLocation = clubLocation;
    }

    const next = "/register/finish?t=" + packSignUp(signUp);
    const to = await signIn("email", { email: signUp.email, redirect: false, redirectTo: next });
    if (typeof to === "string" && /[?&]error=AccessDenied/.test(to)) return no(TOO_MANY, 429);
    if (typeof to === "string" && /[?&]error=/.test(to)) throw new Error("The email didn't go out: " + to);
    return NextResponse.json({ ok: true, next });
  } catch (error) {
    console.error("Couldn't start a sign-up", error);
    if ((error as { type?: string } | null)?.type === "AccessDenied") return no(TOO_MANY, 429);
    return no("We couldn't send your code. Try again in a minute.", 502);
  }
}
