import "server-only";
import { MAX_PHOTOS } from "@/app/portal/results/limits";
import { getRecord, updateRecord, uploadAttachment } from "@/lib/airtable";
import { parseDollars } from "@/lib/format";
import { today } from "./project-data";

export type Answer = { ok: boolean; message: string };
export type ResultsInput = { id: string; collected: string; spent: string; people: string; change: string; paymentReported?: boolean };
/** A club whose answers can still change. Whoever calls these checks that first. */
export type OpenClub = {
  participationId: string;
  /** Its Team Fundraisers record. */
  fundraiserId: () => Promise<string>;
  /** The day it first answered, or empty. */
  sentOn: string;
  acceptPaymentReport?: boolean;
};
export const CLOSED: Answer = { ok: false, message: "Your answers can't be changed anymore. Email us if something's off." };

/** Check and save what a club told us about its event. */
export async function storeResults(input: ResultsInput, findClub: () => Promise<OpenClub | null>): Promise<Answer> {
  const collected = parseDollars(input.collected);
  const spent = parseDollars(input.spent || "0");
  const people = /^\d{1,6}$/.test(input.people.trim()) ? Number(input.people) : null;
  if (collected === null || spent === null) return { ok: false, message: "Enter the money as numbers, like 250 or 12.50." };
  if (people === null) return { ok: false, message: "Enter how many people came as a whole number. A guess is fine." };
  if (input.change.length > 2000) return { ok: false, message: "That last answer is too long. Keep it under 2,000 characters." };

  const club = await findClub();
  if (!club) return CLOSED;
  try {
    await updateRecord("Team Fundraisers", await club.fundraiserId(), {
      "Money Collected": collected,
      "Money Spent": spent,
      "People Who Came": people,
      "What They'd Change": input.change.trim(),
      "Results Sent": club.sentOn || today(),
      ...(club.acceptPaymentReport && typeof input.paymentReported === "boolean"
        ? { "Payment Reported": input.paymentReported } : {}),
    });
    // Admins see this as what the club says it raised.
    await updateRecord("Teams History", club.participationId, { "Reported Cents": Math.max(0, Math.round((collected - spent) * 100)) });
    return { ok: true, message: "Saved. Thank you!" };
  } catch (error) {
    console.error("Couldn't save results", { participation: club.participationId }, error);
    return { ok: false, message: "Couldn't save that. Try again in a minute." };
  }
}

/** Save one photo, already shrunk to a JPEG by the form. */
export async function storePhoto(form: FormData, findClub: () => Promise<OpenClub | null>): Promise<Answer> {
  const photo = form.get("photo");
  if (!(photo instanceof File) || photo.size > 2_500_000) return { ok: false, message: "That photo is too big." };
  const bytes = Buffer.from(await photo.arrayBuffer());
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return { ok: false, message: "That file isn't a photo we can use." };

  const club = await findClub();
  if (!club) return CLOSED;
  try {
    const id = await club.fundraiserId();
    const count = await photoCount(id);
    if (count >= MAX_PHOTOS) return { ok: false, message: `You can send up to ${MAX_PHOTOS} photos.` };
    await uploadAttachment("Team Fundraisers", id, "Photos", { name: `event-${count + 1}.jpg`, type: "image/jpeg", bytes });
    return { ok: true, message: "" };
  } catch (error) {
    console.error("Couldn't save a photo", error);
    return { ok: false, message: "That photo didn't go through." };
  }
}

/** How many photos a fundraiser has, read fresh. */
export async function photoCount(fundraiserId: string) {
  return (await getRecord<{ Photos?: unknown[] }>("Team Fundraisers", fundraiserId))?.fields.Photos?.length ?? 0;
}
