"use server";
import { auth } from "@/auth";
import { getRecord, updateRecord } from "@/lib/airtable";
import { accessibleTeams } from "@/lib/fundraise/access";
import { clubFromLink } from "@/lib/fundraise/club-invite";
import { NO_IDEA } from "@/lib/fundraise/idea";
import { str } from "@/lib/fundraise/project-data";
import { signUpProject } from "@/lib/fundraise/signup-data";
import { submitRecruitment } from "@/lib/fundraise/recruitment-service";
import { openSignUp } from "@/lib/fundraise/sign-up-token";

/** Add the club from an emailed link. Returns where to go next, or nothing if it didn't save. Safe to run twice. */
export async function finishSignUp(token: string): Promise<string> {
  const signUp = openSignUp(token);
  const email = (await auth())?.user?.email?.trim().toLowerCase();
  if (!signUp || !email || email !== signUp.email) return "";
  try {
    const teamId = signUp.code ? (await clubFromLink(signUp.code))?.teamId : signUp.teamId;
    if (teamId && (await accessibleTeams(email)).includes(teamId)) return "/portal";

    const form = new FormData();
    form.set("name", signUp.name);
    form.set("teamId", signUp.teamId ?? "new");
    form.set("clubName", signUp.clubName ?? "");
    form.set("clubLocation", signUp.clubLocation ?? "");
    // They plan the rest with us, and can change it in their portal.
    form.set("idea", NO_IDEA);
    form.set("goal", String((await signUpProject()).share));
    form.set("method", "hybrid");
    const approved = await submitRecruitment(form, email, signUp.code ?? "");
    if (signUp.instagram) {
      // A brand new club has no ID until it's in. Skip it if this person runs more than one.
      const mine = teamId ? [teamId] : approved ? await accessibleTeams(email) : [];
      if (mine.length === 1) await saveInstagram(mine[0], signUp.instagram);
    }
    return approved ? "/register/welcome" : "/register/thanks";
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
