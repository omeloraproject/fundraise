"use server";
// Writing to a table drops its saved copy, and the open page updates by itself.
// Don't add revalidatePath here: it drops every table and makes each click slow.
import { invalidateTable, listAllRecords, updateRecord, updateRecords } from "@/lib/airtable";
import { requireFundraiseAdmin } from "@/lib/fundraise/admin";
import { openClubPage } from "@/lib/fundraise/club-pages";
import { getClubs, getTeam } from "@/lib/fundraise/admin-data";
import { today } from "@/lib/fundraise/project-data";
import { ADMIN_TABLES } from "@/lib/fundraise/tables";

/** Load everything from Airtable again. */
export async function refreshAdmin() {
  await requireFundraiseAdmin();
  try {
    // If Airtable is down, keep the saved copies so the pages still open.
    await listAllRecords("Projects", { fields: ["Project Name"] });
  } catch (error) {
    console.error("Refresh failed", error);
    return { ok: false };
  }
  ADMIN_TABLES.forEach(invalidateTable);
  return { ok: true };
}

/** Remember that clubs were sent their links today, or undo it. */
export async function markLinksSent(projectId: string, clubIds: string[], sent: boolean) {
  await requireFundraiseAdmin();
  const targeted = new Set((await getClubs(projectId)).filter(c => c.targeted).map(c => c.id));
  if (!clubIds.length || !clubIds.every(id => targeted.has(id))) throw new Error("Unknown club");
  await updateRecords("Recruitments", clubIds, {
    "Distribution Date": sent ? today() : null,
    "Distribution Status": sent ? "Distributed" : "Not distributed",
  });
}

const MILESTONES = { kickoff: "Meeting Completed", funds: "Funds Submitted" } as const;
export type Milestone = keyof typeof MILESTONES;

/** Mark a team's kickoff call or funds as done today, or undo it. */
export async function setMilestone(teamId: string, milestone: Milestone, done: boolean) {
  await requireFundraiseAdmin();
  if (!Object.hasOwn(MILESTONES, milestone) || !(await getTeam(teamId))) throw new Error("Unknown team");
  await updateRecord("Teams History", teamId, { [MILESTONES[milestone]]: done ? today() : null });
}

const REQUESTS = {
  helped: () => ({ "Help Handled": today() }),
  cancel: () => ({ Cancelled: today() }),
  /** Keep a fundraiser that the club asked to cancel, or bring back a cancelled one. */
  keep: () => ({ "Cancel Asked": null, "Cancel Reason": null, Cancelled: null }),
} as const;
export type RequestAnswer = keyof typeof REQUESTS;

/** Answer what a club asked for on "Something changed?". */
export async function answerRequest(teamId: string, answer: RequestAnswer) {
  await requireFundraiseAdmin();
  if (!Object.hasOwn(REQUESTS, answer) || !(await getTeam(teamId))) throw new Error("Unknown team");
  await updateRecord("Teams History", teamId, REQUESTS[answer]());
}

/** Make a club's public page and its Givebutter form. Safe to run again. */
export async function makeClubPage(teamId: string) {
  await requireFundraiseAdmin();
  try {
    await openClubPage(teamId);
    return { ok: true, message: "Page made." };
  } catch (error) {
    console.error("Couldn't make a club page", { teamId }, error);
    const reason = error instanceof Error ? error.message : "";
    return { ok: false, message:
      /GIVEBUTTER_API_KEY/.test(reason) ? "Add your Givebutter key first, then try again."
      : /^Givebutter/.test(reason) ? "Givebutter didn't make the form. Try again in a minute."
      : /two fundraisers/.test(reason) ? "This club has two fundraisers for this project in Airtable. Delete one, then try again."
      : "Couldn't make the page. Try again." };
  }
}
