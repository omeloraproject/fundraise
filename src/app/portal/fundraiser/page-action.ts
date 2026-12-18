"use server";
import { openClubPage } from "@/lib/fundraise/club-pages";
import { portalData } from "@/lib/fundraise/portal-data";

/** Make the club's page. It's normally made at sign-up; this is for when that didn't work. */
export async function makePage(form: FormData) {
  const id = String(form.get("id") || "");
  const team = (await portalData({ fresh: true })).find(t => t.editable && t.participation.length === 1 && t.participation[0].id === id);
  if (!team) throw new Error("Access denied");
  await openClubPage(id);
}
