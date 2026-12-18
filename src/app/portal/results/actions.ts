"use server";
import { portalData } from "@/lib/fundraise/portal-data";
import { storePhoto, storeResults, type Answer, type OpenClub, type ResultsInput } from "@/lib/fundraise/save-results";

/** The captain's own club, if its answers can still change. */
async function openClub(participationId: string): Promise<OpenClub | null> {
  const club = (await portalData({ fresh: true })).find(t => t.editable && t.fundraiserId &&
    t.participation.length === 1 && t.participation[0].id === participationId);
  if (!club || club.participation[0].fields["Funds Submitted"]) return null;
  return { participationId, fundraiserId: async () => club.fundraiserId, sentOn: club.results?.sentOn ?? "" };
}

export async function saveResults(input: ResultsInput): Promise<Answer> {
  return storeResults(input, () => openClub(input.id));
}

export async function addPhoto(form: FormData): Promise<Answer> {
  return storePhoto(form, () => openClub(String(form.get("id") ?? "")));
}
