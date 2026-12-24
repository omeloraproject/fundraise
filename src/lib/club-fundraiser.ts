import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { read } from "@/lib/fundraise/tables";
import { str } from "@/lib/fundraise/project-data";

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());

/** The club's advisor asked us to stop. That covers every page the club has, including ones from before Bridge. */
export const stoppedByAdvisor = cache(async (teamId: string) =>
  process.env.CLUBS_ENABLED === "1" && (await prisma.clubProfile.findUnique({ where: { teamId }, select: { advisorDecision: true } }))?.advisorDecision === "no");

/** A public fundraiser made in Bridge, or null. Drafts and anything in review stay private. */
export const getClubFundraiser = cache(async (slug: string) => {
  if (process.env.CLUBS_ENABLED !== "1") return null;
  const f = await prisma.clubFundraiser.findUnique({
    where: { slug },
    include: { items: { orderBy: { sort: "asc" } }, cover: { select: { updatedAt: true } }, payments: { select: { grossCents: true, refundedCents: true, lines: { select: { itemId: true, quantity: true } } } } },
  });
  if (!f || !["published", "ended", "cancelled"].includes(f.status)) return null;
  const project = (await read.projects()).find((p) => p.id === f.projectId);
  const kept = f.payments.filter((p) => p.refundedCents < p.grossCents);
  const items = f.items.map((i) => ({ ...i, sold: kept.flatMap((p) => p.lines).filter((l) => l.itemId === i.id).reduce((n, l) => n + l.quantity, 0) }));
  const last = f.kind === "product" ? f.orderDeadline : f.kind === "ticketed" ? f.eventDate : null;
  const state = f.status === "cancelled" ? "cancelled" as const : f.status === "ended" || (last && last < today()) ? "over" as const
    : f.pausedAt ? "paused" as const
    : f.kind !== "donation" && items.every((i) => i.quantity !== null && i.sold >= i.quantity) ? "sold-out" as const : "open" as const;
  return {
    ...f, items, state, supporters: kept.length, collectedCents: f.payments.reduce((n, p) => n + p.grossCents - p.refundedCents, 0),
    project: { id: f.projectId, name: f.projectName, slug: str(project?.fields.Slug), summary: str(project?.fields.Summary) },
  };
});
