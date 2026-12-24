import "server-only";
import { cachedRecords } from "@/lib/airtable";
import { fundraiserState } from "@/lib/club-fundraiser";
import { verifiedGifts } from "@/lib/fundraise/admin-data";
import { rowsFor } from "@/lib/fundraise/fundraiser-rows";
import { links, str, today } from "@/lib/fundraise/project-data";
import { read } from "@/lib/fundraise/tables";
import { prisma } from "@/lib/prisma";

export type PublicFundraiser = { slug: string; title: string; club: string; project: string; image: string; raisedCents: number; goalCents: number; open: boolean; newest: string };

/** Fundraisers clubs made in Bridge. Drafts, paused and cancelled ones aren't listed. */
async function fromBridge(): Promise<PublicFundraiser[]> {
  const rows = await prisma.clubFundraiser.findMany({
    where: { status: { in: ["published", "ended"] }, slug: { not: null }, pausedAt: null },
    include: { items: true, cover: { select: { updatedAt: true } }, payments: { select: { grossCents: true, refundedCents: true, lines: { select: { itemId: true, quantity: true } } } } },
  });
  return rows.map((f) => {
    const { state, collectedCents } = fundraiserState(f);
    return { slug: f.slug!, title: f.title, club: f.teamName, project: f.projectName, image: f.cover ? `/give/${f.slug}/cover?v=${f.cover.updatedAt.getTime()}` : `/api/project-photo/${f.projectId}`, raisedCents: collectedCents, goalCents: f.goalCents, open: state === "open", newest: (f.publishedAt ?? f.createdAt).toISOString() };
  });
}

/** Club pages from before Bridge. Only clubs that omelora.org already shows on its Teams page. */
async function fromAirtable(bridge: boolean): Promise<PublicFundraiser[]> {
  const [fundraisers, participations, projects, donations, teams, own, stopped] = await Promise.all([
    read.fundraisers(), read.participations(), read.projects(), read.donations(),
    cachedRecords("Teams", { filterByFormula: "{Status}='Approved'", fields: ["Team Name"] }),
    bridge ? prisma.clubFundraiser.findMany({ where: { airtableId: { not: null } }, select: { airtableId: true } }) : [],
    bridge ? prisma.clubProfile.findMany({ where: { advisorDecision: "no" }, select: { teamId: true } }) : [],
  ]);
  const names = new Map(teams.map((t) => [t.id, str(t.fields["Team Name"]).trim()]));
  // Bridge copies its fundraisers into the same table, so leave those out here.
  const skip = new Set(own.map((f) => f.airtableId)), noTeams = new Set(stopped.map((t) => t.teamId));
  return participations.flatMap((p) => {
    const row = rowsFor(p, fundraisers)[0], teamId = links(p.fields.Team)[0], club = names.get(teamId);
    const project = projects.find((x) => x.id === links(row?.fields["Linked Project"])[0]);
    if (!row || !club || !project || p.fields.Cancelled || noTeams.has(teamId) || skip.has(row.id) || !str(row.fields.Slug) || !str(row.fields["Givebutter Code"])) return [];
    const gifts = verifiedGifts(donations, project.id).filter((d) => links(d.fields["Linked Team Project"]).includes(row.id));
    const end = str(project.fields["Campaign End"]), name = str(project.fields["Project Name"]).trim();
    return [{
      slug: str(row.fields.Slug), title: club, club, project: name, image: `/api/project-photo/${project.id}`,
      raisedCents: gifts.reduce((n, d) => n + Math.round(Number(d.fields.Value ?? 0) * 100), 0), goalCents: Number(p.fields["Goal Cents"] ?? 0),
      open: str(project.fields.Status) !== "Completed" && !(end && end < today()), newest: str(p.fields["Registered Date"]),
    }];
  });
}

/** Every club fundraiser anyone can see, open ones first and newest first. */
export async function publicFundraisers(): Promise<PublicFundraiser[]> {
  const bridge = process.env.CLUBS_ENABLED === "1";
  const all = (await Promise.all([bridge ? fromBridge() : [], fromAirtable(bridge)])).flat();
  return all.sort((a, b) => Number(b.open) - Number(a.open) || b.newest.localeCompare(a.newest));
}
