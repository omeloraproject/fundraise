import "server-only";
import { getRecord } from "@/lib/airtable";
import { isClubCode } from "./club-links";
import { links, str } from "./project-data";

/** The targeted club behind a sign-up link, or null if the link isn't real. */
export async function clubFromLink(code: unknown) {
  if (!isClubCode(code)) return null;
  const row = await getRecord<Record<string, unknown>>("Recruitments", "rec" + code);
  if (!row || str(row.fields.Key).startsWith("application:")) return null;
  const [projects, teams] = [links(row.fields.Project), links(row.fields.Team)];
  if (projects.length !== 1 || teams.length !== 1) return null;
  return {
    recruitmentId: row.id,
    projectId: projects[0],
    teamId: teams[0],
    name: str(row.fields["Club Name"]),
    liaisonTerms: links(row.fields["Liaison Term"]),
  };
}
