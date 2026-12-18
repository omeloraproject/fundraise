"use server";
import { revalidatePath } from "next/cache";
import { listAllRecords, updateRecord } from "@/lib/airtable";
import { parseDollars } from "@/lib/format";
import { realIdea } from "@/lib/fundraise/idea";
import { METHOD_LABELS } from "@/lib/fundraise/methods";
import { portalData } from "@/lib/fundraise/portal-data";
import { links, longDate, str } from "@/lib/fundraise/project-data";
import { read } from "@/lib/fundraise/tables";
import { prisma } from "@/lib/prisma";

type Answer = { ok: boolean; message: string };
const no = (message: string): Answer => ({ ok: false, message });

/** Save just the idea, and keep everything else as it is. */
export async function saveIdea(id: string, idea: string): Promise<Answer> {
  const p = (await portalData({ fresh: true })).flatMap(t => t.participation).find(p => p.id === id)?.fields;
  if (!p) return no("This can't be changed here anymore. Email us and we'll help.");
  if (!realIdea(String(idea ?? ""))) return no("Add your idea in a few words.");
  const form = new FormData();
  form.set("id", id);
  form.set("idea", String(idea));
  form.set("method", str(p["Fundraiser Type"]) || "hybrid");
  form.set("goal", String(Number(p["Goal Cents"] || 0) / 100));
  form.set("date", str(p["Event Date"]));
  const answer = await saveFundraiser(form);
  if (answer.ok) revalidatePath("/portal");
  return answer;
}

export async function saveFundraiser(form: FormData): Promise<Answer> {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  const [id, idea, method, date] = [text("id"), text("idea"), text("method"), text("date")];
  const goal = parseDollars(text("goal"));
  if (!realIdea(idea) || idea.length > 2000) return no("Add your idea in a few words.");
  if (!Object.hasOwn(METHOD_LABELS, method)) return no("Pick how you'll raise money.");
  if (goal === null) return no("Enter your goal as a number, like 200.");

  const project = (await read.currentProject())?.fields;
  const [start, end] = [str(project?.["Campaign Start"]), str(project?.["Campaign End"])];
  if (date) {
    const real = /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
    if (!real || (start && date < start) || (end && date > end)) {
      return no(start && end ? `Pick a date from ${longDate(start)} to ${longDate(end)}.` : "Pick a real date.");
    }
  }

  try {
    return await prisma.$transaction(async tx => {
      const lock = "fundraise:recruitment-review:v1";
      await tx.$executeRaw`INSERT INTO "FundraiseRegistrationLock" ("key","updatedAt") VALUES (${lock},NOW()) ON CONFLICT ("key") DO NOTHING`;
      await tx.$queryRaw`SELECT "key" FROM "FundraiseRegistrationLock" WHERE "key"=${lock} FOR UPDATE`;

      const team = (await portalData({ fresh: true })).find(t => t.editable && t.participation.length === 1 && t.participation[0].id === id);
      if (!team) return no("This can't be changed here anymore. Email us and we'll help.");
      const rows = (await listAllRecords<Record<string, unknown>>("Team Fundraisers")).filter(r => links(r.fields["Teams History"]).includes(id));
      // Never change a record that's also tied to another club or project.
      const ours = rows.every(r => links(r.fields["Teams History"]).length === 1 &&
        links(r.fields["Linked Team"]).length === 1 && links(r.fields["Linked Team"])[0] === team.id &&
        JSON.stringify(links(r.fields["Linked Project"])) === JSON.stringify(links(team.participation[0].fields.Project)));
      if (rows.length > 1 || !ours) throw new Error("Fundraiser links need to be fixed in Airtable");

      await updateRecord("Teams History", id, { "Fundraiser Idea": idea, "Fundraiser Type": method, "Goal Cents": Math.round(goal * 100), "Event Date": date || null });
      if (rows[0]) await updateRecord("Team Fundraisers", rows[0].id, { "Fundraiser Idea": idea, "Fundraiser Type": method, "Fundraising Goal": goal, "Fundraiser Date": date || null });
      return { ok: true, message: "Saved!" };
    }, { timeout: 60000 });
  } catch (error) {
    console.error("Couldn't save a fundraiser", { participation: id }, error);
    return no("Couldn't save that. Try again in a minute.");
  }
}
