"use server";
import { updateRecord } from "@/lib/airtable";
import { portalData } from "@/lib/fundraise/portal-data";
import { longDate, projectId, str, today } from "@/lib/fundraise/project-data";
import { read } from "@/lib/fundraise/tables";
import { eventDates } from "./dates";

type Answer = { ok: boolean; message: string };
const TRY_AGAIN = { ok: false, message: "Couldn't save that. Try again in a minute." };
const CLOSED = { ok: false, message: "This can't be changed here anymore. Email us and we'll help." };

/** The captain's own club, while its fundraiser is still open. */
async function ownClub(participationId: string) {
  return (await portalData({ fresh: true })).find(t => t.editable && t.participation.length === 1 && t.participation[0].id === participationId);
}
type Club = NonNullable<Awaited<ReturnType<typeof ownClub>>>;
/** Once they've told us how it went or sent their funds, the date and the plan are settled. */
const settled = (club: Club) => !!club.results || !!club.participation[0].fields["Funds Submitted"];

async function save(id: string, fields: Record<string, string | null>, message: string): Promise<Answer> {
  try {
    await updateRecord("Teams History", id, fields);
    return { ok: true, message };
  } catch (error) {
    console.error("Couldn't save a club's change", { participation: id }, error);
    return TRY_AGAIN;
  }
}

export async function moveDate(id: string, date: string): Promise<Answer> {
  const club = await ownClub(id);
  if (!club || settled(club)) return CLOSED;
  const project = (await read.projects()).find(p => p.id === projectId());
  const { min, max } = eventDates(str(project?.fields["Campaign Start"]), str(project?.fields["Campaign End"]), today());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
    return { ok: false, message: "Pick a new date." };
  }
  if (date < min || (max && date > max)) {
    return { ok: false, message: max ? `Pick a date from ${longDate(min)} to ${longDate(max)}.` : `Pick a date from ${longDate(min)} on.` };
  }
  try {
    if (club.fundraiserId) await updateRecord("Team Fundraisers", club.fundraiserId, { "Fundraiser Date": date });
    await updateRecord("Teams History", id, { "Event Date": date });
    return { ok: true, message: `Your new date is ${longDate(date)}.` };
  } catch (error) {
    console.error("Couldn't move a club's date", { participation: id }, error);
    return TRY_AGAIN;
  }
}

/** Tell admins a club wants to cancel. Nothing closes until one of them confirms it. */
export async function askToCancel(id: string, reason: string): Promise<Answer> {
  const note = reason.trim();
  if (!note || note.length > 2000) return { ok: false, message: "Tell us why in a sentence or two." };
  const club = await ownClub(id);
  if (!club || settled(club)) return CLOSED;
  return save(id, { "Cancel Reason": note, "Cancel Asked": today() }, "We got it. We'll be in touch before anything closes.");
}

export async function keepGoing(id: string): Promise<Answer> {
  if (!await ownClub(id)) return CLOSED;
  return save(id, { "Cancel Reason": null, "Cancel Asked": null }, "Great, your fundraiser is still on.");
}

export async function askForHelp(id: string, request: string): Promise<Answer> {
  const note = request.trim();
  if (!note || note.length > 2000) return { ok: false, message: "Tell us what you need in a sentence or two." };
  if (!await ownClub(id)) return CLOSED;
  return save(id, { "Help Request": note, "Help Asked": today(), "Help Handled": null }, "We got it. We'll be in touch soon.");
}
