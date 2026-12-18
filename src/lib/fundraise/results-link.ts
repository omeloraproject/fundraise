import "server-only";
import { realIdea } from "./idea";
import { getRecord } from "@/lib/airtable";
import { isClubCode } from "./club-links";
import { resultsFor, rowsFor } from "./fundraiser-rows";
import { links, projectId, str } from "./project-data";
import { read } from "./tables";

/**
 * The club behind a /results link, or null. These only work for projects other than
 * the current one: clubs in the current project sign in and answer there.
 */
export async function clubFromResultsLink(code: unknown) {
  if (!isClubCode(code)) return null;
  const participation = await getRecord<Record<string, unknown>>("Teams History", "rec" + code);
  const [teamId, project] = [links(participation?.fields.Team)[0], links(participation?.fields.Project)[0]];
  if (!participation || !teamId || !project || project === projectId()) return null;

  const [team, projects, fundraisers] = await Promise.all([
    getRecord<Record<string, unknown>>("Teams", teamId), read.projects(), read.fundraisers(),
  ]);
  const results = resultsFor(participation, fundraisers);
  return {
    participationId: participation.id,
    name: str(team?.fields["Team Name"]).trim() || "Your club",
    project: str(projects.find(p => p.id === project)?.fields["Project Name"]).trim(),
    idea: realIdea(str(participation.fields["Fundraiser Idea"])),
    results,
    fundraiserId: rowsFor(participation, fundraisers)[0]?.id ?? "",
    /** Settled once we have their money or the fundraiser was cancelled. */
    locked: !!str(participation.fields["Funds Submitted"]) || !!str(participation.fields.Cancelled),
  };
}
