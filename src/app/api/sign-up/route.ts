import { NextResponse } from "next/server";
import { readJsonObject, RequestBodyError } from "@/lib/request-json";
import { signIn } from "@/auth";
import { getClubOptions } from "@/lib/fundraise/admin-data";
import { clubFromLink } from "@/lib/fundraise/club-invite";
import { clubsAlreadyIn, signUpProject } from "@/lib/fundraise/signup-data";
import type { PendingSignUp } from "@/lib/fundraise/sign-up-token";
import {
  createPendingRegistration,
  discardPendingRegistration,
  purgeExpiredRegistrations,
} from "@/lib/fundraise/pending-registration";
import { parseDollars } from "@/lib/format";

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
  let body: Record<string, unknown>;

  try {
    body = await readJsonObject(request);
  } catch (error) {
    if (error instanceof RequestBodyError) {
      return no(error.message, error.status);
    }

    return no("Invalid request");
  }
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

  const idea = typeof body.idea === "string" ? body.idea.trim() : "";
  const method = text(body.method, 40);
  const goal = text(body.goal, 40);
  const eventDate = text(body.eventDate, 20);

  if (!idea || idea.length > 2000) {
    return no("Tell us your fundraiser idea.");
  }

  if (!["donation", "ticketed-event", "product-sale", "offline", "hybrid"].includes(method)) {
    return no("Choose a fundraiser type.");
  }

  const parsedGoal = goal ? parseDollars(goal) : null;

  if (goal && (
    parsedGoal === null ||
    !Number.isFinite(parsedGoal) ||
    parsedGoal <= 0
  )) {
    return no("Enter a valid fundraising goal.");
  }

  if (eventDate && (
    !/^\d{4}-\d{2}-\d{2}$/.test(eventDate) ||
    Number.isNaN(Date.parse(eventDate)) ||
    new Date(eventDate).toISOString().slice(0, 10) !== eventDate
  )) {
    return no("Enter a valid fundraiser date.");
  }

  signUp.idea = idea;
  signUp.method = method;
  signUp.goal = parsedGoal === null ? "" : String(parsedGoal);
  signUp.eventDate = eventDate;

  try {
    const [project, taken] = await Promise.all([signUpProject(signUp.projectId), clubsAlreadyIn(signUp.projectId)]);
    if (!project.open || signUp.projectId !== project.id) return no("Sign-ups for this project aren't open right now.", 409);

    if (eventDate && (
      (project.start && eventDate < project.start) ||
      (project.end && eventDate > project.end)
    )) {
      return no("Choose a date within the project period.");
    }

    if (code) {
      const club = await clubFromLink(code);
      if (!club || club.projectId !== project.id) return no("That sign-up link doesn't work anymore. Pick your club from the list.");
      if (taken.has(club.teamId)) return no("Your club is already in. Ask its captain to send you an invite.", 409);
      signUp.code = code;
    } else if (teamId && teamId !== "new") {
      if (!(await getClubOptions()).some(c => c.id === teamId)) return no("Pick your club from the list, or add it.");
      if (taken.has(teamId)) return no("Your club is already in. Ask its captain to send you an invite.", 409);
      signUp.teamId = teamId;
    } else {
      if (!clubName || !clubLocation) return no("Tell us your club's name and its city and state.");
      signUp.clubName = clubName;
      signUp.clubLocation = clubLocation;
    }

    await purgeExpiredRegistrations().catch(() => undefined);
    const token = await createPendingRegistration(signUp);
    const next = "/register/finish?t=" + token;
    let to;

    try {
      to = await signIn("email", {
        email: signUp.email,
        redirect: false,
        redirectTo: next
      });
    } catch (error) {
      if ((error as { type?: string })?.type === "AccessDenied") {
        await discardPendingRegistration(token).catch(() => undefined);
      }

      throw error;
    }

    if (typeof to === "string" && /[?&]error=AccessDenied/.test(to)) {
      await discardPendingRegistration(token).catch(() => undefined);
      return no(TOO_MANY, 429);
    }
    if (typeof to === "string" && /[?&]error=/.test(to)) throw new Error("The email didn't go out: " + to);
    return NextResponse.json({ ok: true, next });
  } catch (error) {
    console.error("Couldn't start a sign-up", error);
    if ((error as { type?: string } | null)?.type === "AccessDenied") return no(TOO_MANY, 429);
    return no("We couldn't send your code. Try again in a minute.", 502);
  }
}
