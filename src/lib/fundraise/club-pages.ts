import "server-only";
import { after } from "next/server";
import { createRecord, getRecord, listAllRecords, slugifySegment, updateRecord } from "@/lib/airtable";
import { createForm } from "@/lib/givebutter-api";
import { stoppedByAdvisor } from "@/lib/club-fundraiser";
import { prisma } from "@/lib/prisma";
import { teamNames, verifiedGifts } from "./admin-data";
import { rowsFor } from "./fundraiser-rows";
import { realIdea } from "./idea";
import { links, str } from "./project-data";
import { read } from "./tables";

type Fields = Record<string, unknown>;
const num = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : 0;

/** One at a time, so two people can't make two fundraisers or share an address. */
async function locked(work: () => Promise<void>) {
  await prisma.$transaction(async tx => {
    const lock = "fundraise:club-pages:v1";
    await tx.$executeRaw`INSERT INTO "FundraiseRegistrationLock" ("key","updatedAt") VALUES (${lock},NOW()) ON CONFLICT ("key") DO NOTHING`;
    await tx.$queryRaw`SELECT "key" FROM "FundraiseRegistrationLock" WHERE "key"=${lock} FOR UPDATE`;
    await work();
  }, { timeout: 60000, maxWait: 30000 });
}

/** Save a club's Team Fundraisers record for one project. */
function createFundraiser(participation: { id: string; fields: Fields }, name: string, extra: Fields = {}) {
  const p = participation.fields;
  return createRecord<Fields>("Team Fundraisers", {
    Name: name,
    "Linked Team": [links(p.Team)[0]],
    "Linked Project": [links(p.Project)[0]],
    "Teams History": [participation.id],
    "Fundraising Goal": num(p["Goal Cents"]) / 100,
    "Fundraiser Idea": str(p["Fundraiser Idea"]),
    ...(str(p["Fundraiser Type"]) ? { "Fundraiser Type": str(p["Fundraiser Type"]) } : {}),
    ...(str(p["Event Date"]) ? { "Fundraiser Date": str(p["Event Date"]) } : {}),
    ...extra,
  }, { typecast: true });
}

/** The ID of a club's Team Fundraisers record, made now if it's missing. It gets no public page. */
export async function fundraiserIdFor(participationId: string): Promise<string> {
  let id = "";
  await locked(async () => {
    const [participation, fundraisers] = await Promise.all([
      getRecord<Fields>("Teams History", participationId), listAllRecords<Fields>("Team Fundraisers"),
    ]);
    const teamId = links(participation?.fields.Team)[0];
    if (!participation || !teamId || !links(participation.fields.Project)[0]) throw new Error("This club isn't registered for a project");
    const rows = rowsFor(participation, fundraisers);
    if (rows.length > 1) throw new Error("This club has two fundraisers for the same project");
    if (rows[0]) {
      id = rows[0].id;
      if (!links(rows[0].fields["Teams History"]).length) await updateRecord("Team Fundraisers", id, { "Teams History": [participationId] });
      return;
    }
    const team = await getRecord<Fields>("Teams", teamId);
    id = (await createFundraiser(participation, str(team?.fields["Team Name"]).trim() || "Club")).id;
  });
  return id;
}

/**
 * Make a registered club's public page and the Givebutter form on it. Does only
 * what's missing, so it's safe to run again if Givebutter was down.
 */
export async function openClubPage(participationId: string) {
  await locked(async () => {
    const participation = await getRecord<Fields>("Teams History", participationId);
    const [teamId, projectId] = [links(participation?.fields.Team)[0], links(participation?.fields.Project)[0]];
    if (!participation || !teamId || !projectId) throw new Error("This club isn't registered for a project");

    const [team, project, fundraisers] = await Promise.all([
      getRecord<Fields>("Teams", teamId),
      getRecord<Fields>("Projects", projectId),
      listAllRecords<Fields>("Team Fundraisers"),
    ]);
    const name = str(team?.fields["Team Name"]).trim();
    const projectName = str(project?.fields["Project Name"]).trim();
    if (!name) throw new Error("The club has no name");

    const rows = rowsFor(participation, fundraisers);
    if (rows.length > 1) throw new Error("This club has two fundraisers for the same project");

    const taken = new Set(fundraisers.filter(f => f.id !== rows[0]?.id).map(f => str(f.fields.Slug)));
    const base = slugifySegment(name.replace(/['’]/g, ""));
    const options = [base, `${base}-${str(project?.fields.Slug) || slugifySegment(projectName)}`];
    const slug = str(rows[0]?.fields.Slug) || options.find(s => !taken.has(s)) || `${base}-${participationId.slice(-6).toLowerCase()}`;

    const fundraiser = rows[0] ?? await createFundraiser(participation, name, { Slug: slug });
    if (rows[0] && (!str(rows[0].fields.Slug) || !links(rows[0].fields["Teams History"]).length)) {
      await updateRecord("Team Fundraisers", rows[0].id, { Slug: slug, "Teams History": [participationId] });
    }

    // Bridge runs the payments for its own fundraisers. Ones on Stripe have no Givebutter form, and must not get one here.
    const fromBridge = process.env.CLUBS_ENABLED === "1" && await prisma.clubFundraiser.findFirst({ where: { airtableId: fundraiser.id }, select: { id: true } });
    if (!fromBridge && !str(fundraiser.fields["Givebutter Code"])) {
      const form = await createForm(`${name} for ${projectName}`);
      await updateRecord("Team Fundraisers", fundraiser.id, {
        "Givebutter Campaign ID": form.id,
        "Givebutter Code": form.code,
      });
    }
  });
}

/** Make the page once the person has their answer, so signing up stays quick. */
export function openPageSoon(participationId: string) {
  after(async () => {
    try {
      await openClubPage(participationId);
    } catch (error) {
      // The club and admins both get a button to try again.
      console.error("Couldn't make a club page", { participationId }, error);
    }
  });
}

/** Everything a club's public page shows, or null if there isn't one. */
export async function getClubPage(slug: string) {
  const fundraisers = await read.fundraisers();
  const row = fundraisers.find(f => str(f.fields.Slug) === slug || f.id === slug);
  if (!row) return null;

  const [participations, projects, donations] = await Promise.all([
    read.participations(), read.projects(), read.donations(),
  ]);
  const participation = participations.find(p => rowsFor(p, fundraisers).some(f => f.id === row.id));
  const project = projects.find(p => p.id === links(row.fields["Linked Project"])[0]);
  if (!participation || !project) return null;

  const teamId = links(participation.fields.Team)[0];
  const name = (await teamNames([teamId])).get(teamId) || str(row.fields.Name);
  const gifts = verifiedGifts(donations, project.id)
    .filter(d => links(d.fields["Linked Team Project"]).includes(row.id))
    .sort((a, b) => str(b.fields["Donation Date"]).localeCompare(str(a.fields["Donation Date"])));

  return {
    slug: str(row.fields.Slug) || row.id,
    paused: await stoppedByAdvisor(teamId),
    code: str(row.fields["Givebutter Code"]),
    cancelled: !!participation.fields.Cancelled,
    name,
    idea: realIdea(str(participation.fields["Fundraiser Idea"])),
    eventDate: str(participation.fields["Event Date"]),
    goal: num(participation.fields["Goal Cents"]) / 100,
    raised: gifts.reduce((cents, d) => cents + Math.round(num(d.fields.Value) * 100), 0) / 100,
    /** Newest first. First names only, since anyone can open this page. */
    gifts: gifts.map(d => ({
      id: d.id,
      name: str(d.fields["Donor Name"]).trim().split(/\s+/)[0] || "Someone",
      amount: num(d.fields.Value),
      date: str(d.fields["Donation Date"]),
    })),
    project: {
      id: project.id,
      name: str(project.fields["Project Name"]).trim(),
      summary: str(project.fields.Summary).trim(),
      story: str(project.fields["Project Summary"]).trim(),
    },
  };
}
