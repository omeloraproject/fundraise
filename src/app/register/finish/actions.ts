"use server";
import { auth } from "@/auth";
import { clubFromLink } from "@/lib/fundraise/club-invite";
import { getRecord, updateRecord } from "@/lib/airtable";
import { NO_IDEA } from "@/lib/fundraise/idea";
import { str } from "@/lib/fundraise/project-data";
import { signUpProject } from "@/lib/fundraise/signup-data";
import { submitRecruitment } from "@/lib/fundraise/recruitment-service";
import { resolveRegistration } from "@/lib/fundraise/resolve-registration";
import { completePendingRegistration } from "@/lib/fundraise/pending-registration";

/** Add the club from an emailed link. Returns where to go next, or nothing if it didn't save. Safe to run twice. */
export async function finishSignUp(token: string): Promise<string> {
  const pending = await resolveRegistration(token);
  const signUp = pending?.answers;
  const email = (await auth())?.user?.email?.trim().toLowerCase();
  if (!signUp || !email || email !== signUp.email) return "";

  if (
    pending?.completedAt &&
    (pending.destination === "/register/welcome" ||
     pending.destination === "/register/thanks")
  ) {
    return pending.destination + "?project=" +
      encodeURIComponent(signUp.projectId);
  }

  try {

    const form = new FormData();
    form.set("name", signUp.name);
    form.set("teamId", signUp.teamId ?? "new");
    form.set("clubName", signUp.clubName ?? "");
    form.set("clubLocation", signUp.clubLocation ?? "");
    // Preserve submitted fundraiser answers, with defaults for legacy links.
    form.set("idea", signUp.idea ?? NO_IDEA);
    form.set("goal", signUp.goal || String((await signUpProject(signUp.projectId)).share));
    form.set("method", signUp.method ?? "hybrid");
    form.set("eventDate", signUp.eventDate ?? "");
    const approved = await submitRecruitment(form, email, signUp.code ?? "", signUp.projectId);
    if (approved && signUp.instagram && signUp.code) {
      const invited = await clubFromLink(signUp.code);
      if (invited && invited.projectId === signUp.projectId) {
        await saveInstagram(invited.teamId, signUp.instagram);
      }
    }
    const destination = approved
      ? "/register/welcome"
      : "/register/thanks";

    if (/^[A-Za-z0-9_-]{43}$/.test(token)) {
      await completePendingRegistration(token, destination);
    }

    return destination + "?project=" +
      encodeURIComponent(signUp.projectId);
  } catch (error) {
    console.error("Couldn't finish a sign-up", error);
    return "";
  }
}

/** Keep the club's Instagram if we didn't have it. Never hold up a sign-up for it. */
async function saveInstagram(teamId: string, instagram: string) {
  try {
    const team = await getRecord<Record<string, unknown>>("Teams", teamId);
    if (team && !str(team.fields["Club Instagram"]).trim()) await updateRecord("Teams", teamId, { "Club Instagram": "@" + instagram });
  } catch (error) {
    console.error("Couldn't save a club's Instagram", { teamId }, error);
  }
}
