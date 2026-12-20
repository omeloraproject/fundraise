"use server";
import { fundraiserIdFor } from "@/lib/fundraise/club-pages";
import { clubFromResultsLink } from "@/lib/fundraise/results-link";
import { storePhoto, storeResults, type Answer, type OpenClub, type ResultsInput } from "@/lib/fundraise/save-results";

/** The link is what lets someone answer, so the club is looked up fresh from it every time. */
async function openClub(code: string): Promise<OpenClub | null> {
  const club = await clubFromResultsLink(code, { fresh: true });
  if (!club || club.locked) return null;
  return {
    participationId: club.participationId,
    fundraiserId: async () => club.fundraiserId || fundraiserIdFor(club.participationId),
    sentOn: club.results?.sentOn ?? "",
    acceptPaymentReport: !!club.holidayPaymentUrl,
  };
}

export async function saveResults(input: ResultsInput): Promise<Answer> {
  return storeResults(input, () => openClub(input.id));
}

export async function addPhoto(form: FormData): Promise<Answer> {
  return storePhoto(form, () => openClub(String(form.get("id") ?? "")));
}
