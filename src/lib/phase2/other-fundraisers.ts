import "server-only";
import { raisedByTeam } from "./admin-data";
import { pageFor, resultsFor } from "./fundraiser-rows";
import { links, projectId, str } from "./project-data";
import { read } from "./tables";

const num = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : 0;

/** What a club did for every project except the current one, newest first. */
export async function otherFundraisers(teamId: string) {
  const [projects, participations, fundraisers, donations] = await Promise.all([
    read.projects(), read.participations(), read.fundraisers(), read.donations(),
  ]);
  return participations.filter(p => links(p.fields.Team).includes(teamId)).flatMap(p => {
    const project = projects.find(x => links(p.fields.Project).includes(x.id));
    if (!project || project.id === projectId()) return [];
    const f = p.fields;
    return [{
      id: p.id,
      project: str(project.fields["Project Name"]).trim(),
      idea: str(f["Fundraiser Idea"]).trim(),
      method: str(f["Fundraiser Type"]),
      date: str(f["Event Date"]),
      /** The last day we know about, for putting them in order. */
      last: str(f["Event Date"]) || str(project.fields["Campaign End"]),
      goal: num(f["Goal Cents"]) / 100,
      raised: raisedByTeam(donations, fundraisers, project.id).get(teamId) ?? 0,
      results: resultsFor(p, fundraisers),
      cancelled: !!str(f.Cancelled),
      fundsSubmitted: str(f["Funds Submitted"]),
      page: pageFor(p, fundraisers)?.slug ?? "",
    }];
  }).sort((a, b) => b.last.localeCompare(a.last) || a.project.localeCompare(b.project));
}
export type OtherFundraiser = Awaited<ReturnType<typeof otherFundraisers>>[number];
