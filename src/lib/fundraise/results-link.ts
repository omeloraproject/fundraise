import "server-only";
import { realIdea } from "./idea";
import { getRecord, listAllRecords } from "@/lib/airtable";
import { clubPageUrl, isClubCode } from "./club-links";
import { resultsFor, rowsFor } from "./fundraiser-rows";
import { links, projectId, str } from "./project-data";
import { read } from "./tables";

/**
 * The club behind a /results link, or null. These only work for projects other than
 * the current one: clubs in the current project sign in and answer there.
 */
export async function clubFromResultsLink(code: unknown, { fresh = false } = {}) {
  if (!isClubCode(code)) return null;
  const participation = await getRecord<Record<string, unknown>>("Teams History", "rec" + code);
  const [teamId, project] = [links(participation?.fields.Team)[0], links(participation?.fields.Project)[0]];
  if (!participation || !teamId || !project || project === projectId() ||
    links(participation.fields.Team).length !== 1 || links(participation.fields.Project).length !== 1) return null;

  const [team, projects, fundraisers] = await Promise.all([
    getRecord<Record<string, unknown>>("Teams", teamId), read.projects(),
    fresh ? listAllRecords<Record<string, unknown>>("Team Fundraisers") : read.fundraisers(),
  ]);
  const rows = rowsFor(participation, fundraisers);
  // Never choose between several records, or send proceeds to a different project.
  if (rows.length > 1) return null;
  const row = rows[0];
  if (row && (links(row.fields["Linked Team"]).length !== 1 || links(row.fields["Linked Team"])[0] !== teamId ||
    links(row.fields["Linked Project"]).length !== 1 || links(row.fields["Linked Project"])[0] !== project)) return null;
  const results = resultsFor(participation, fundraisers);
  const slug = str(row?.fields.Slug);
  const paymentCode = str(row?.fields["Givebutter Code"]);
  const campaignId = str(row?.fields["Givebutter Campaign ID"]);
  const paymentUrl = slug && /^[a-zA-Z0-9-]+$/.test(slug) && paymentCode && campaignId &&
    fundraisers.filter(f => str(f.fields.Slug) === slug || f.id === slug).length === 1 &&
    fundraisers.filter(f => str(f.fields["Givebutter Campaign ID"]) === campaignId).length === 1 &&
    fundraisers.filter(f => str(f.fields["Givebutter Code"]) === paymentCode).length === 1
    ? clubPageUrl(slug) : "";
  const submitted = !!str(participation.fields["Funds Submitted"]);
  const cancelled = !!str(participation.fields.Cancelled);
  return {
    participationId: participation.id,
    name: str(team?.fields["Team Name"]).trim() || "Your club",
    project: str(projects.find(p => p.id === project)?.fields["Project Name"]).trim(),
    idea: realIdea(str(participation.fields["Fundraiser Idea"])),
    results,
    fundraiserId: row?.id ?? "",
    paymentUrl,
    holidayPaymentUrl: ["reclFURktqDPhrNWS", "recGRBioMdGNrpK2E"].includes(project)
      ? "https://givebutter.com/kfk2025" : "",
    submitted,
    cancelled,
    /** Settled once we have their money or the fundraiser was cancelled. */
    locked: submitted || cancelled,
  };
}
