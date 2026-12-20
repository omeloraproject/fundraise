import { links, str } from "./project-data";

type Row = { id: string; fields: Record<string, unknown> };

/** The Team Fundraisers rows for one club in one project. There should be one at most. */
export function rowsFor(participation: Row, fundraisers: Row[]) {
  const linked = fundraisers.filter(f => links(f.fields["Teams History"]).includes(participation.id));
  if (linked.length) return linked;
  const [team, project] = [links(participation.fields.Team)[0], links(participation.fields.Project)[0]];
  return fundraisers.filter(f =>
    !links(f.fields["Teams History"]).length &&
    links(f.fields["Linked Team"]).includes(team) && links(f.fields["Linked Project"]).includes(project));
}

/** A club's public page, or null if it doesn't have one yet. */
export function pageFor(participation: Row, fundraisers: Row[]) {
  const row = rowsFor(participation, fundraisers)[0];
  const slug = str(row?.fields.Slug);
  return slug ? { slug, code: str(row.fields["Givebutter Code"]) } : null;
}

const num = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : 0;

/** What the club told us after its event, or null if it hasn't yet. */
export function resultsFor(participation: Row, fundraisers: Row[]) {
  const row = rowsFor(participation, fundraisers)[0];
  if (!row || !str(row.fields["Results Sent"])) return null;
  const [collected, spent] = [num(row.fields["Money Collected"]), num(row.fields["Money Spent"])];
  return {
    fundraiserId: row.id,
    collected,
    spent,
    /** What's left to send us. */
    net: Math.max(0, Math.round((collected - spent) * 100) / 100),
    people: num(row.fields["People Who Came"]),
    change: str(row.fields["What They'd Change"]),
    sentOn: str(row.fields["Results Sent"]),
    paymentReported: row.fields["Payment Reported"] === true,
  };
}
export type Results = NonNullable<ReturnType<typeof resultsFor>>;
