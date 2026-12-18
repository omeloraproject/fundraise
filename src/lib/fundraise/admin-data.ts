import "server-only";
import { cachedRecords } from "@/lib/airtable";
import { pageFor, resultsFor, type Results } from "./fundraiser-rows";
import { httpsUrl, links, projectId, str } from "./project-data";
import { requestsFor, type Requests } from "./requests";
import { read } from "./tables";

type Row = { id: string; fields: Record<string, unknown> };
const inProject = (rows: Row[], id: string, field = "Project") =>
  rows.filter(r => links(r.fields[field]).includes(id));
const isSignUp = (r: Row) => str(r.fields.Key).startsWith("application:");
const num = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : 0;

// ——— Projects ———

export type Project = {
  id: string; name: string; start: string; end: string;
  goal: number; clubTarget: number; registrationOpen: boolean; current: boolean;
};

/** The current project first, then the others. Finished projects show only if clubs took part. */
export async function getProjects(): Promise<Project[]> {
  const [projects, participations] = await Promise.all([read.projects(), read.participations()]);
  return projects
    .filter(p => p.id === projectId() || !["Completed", "Cancelled", "Paused"].includes(str(p.fields.Status)) ||
      inProject(participations, p.id).length > 0)
    .map(p => ({
      id: p.id,
      name: str(p.fields["Project Name"]).trim(),
      start: str(p.fields["Campaign Start"]),
      end: str(p.fields["Campaign End"]),
      goal: num(p.fields["Fundraising Goal"]),
      clubTarget: num(p.fields["Club Target"]),
      registrationOpen: p.fields["Registration Open"] === true,
      current: p.id === projectId(),
    }))
    .sort((a, b) => Number(b.current) - Number(a.current) || a.name.localeCompare(b.name));
}

/** The project picked in the address, or the current one. */
export async function pickProject(searchParams: Promise<{ project?: string }>) {
  const projects = await getProjects();
  const { project } = await searchParams;
  return { projects, project: projects.find(p => p.id === project) ?? projects[0] };
}

// ——— Money ———

/**
 * Verified gifts for a project. Refunded gifts never count, and a transaction
 * saved more than once counts once.
 */
export function verifiedGifts(donations: Row[], id: string) {
  const seen = new Set<string>();
  return inProject(donations, id, "Linked Project").filter(d => {
    if (d.fields.Status !== "Verified" || d.fields["Refunded At"]) return false;
    const transaction = str(d.fields["Givebutter Transaction ID"]);
    if (transaction && seen.has(transaction)) return false;
    seen.add(transaction);
    return true;
  });
}
const total = (gifts: Row[]) =>
  gifts.reduce((cents, d) => cents + Math.round(num(d.fields.Value) * 100), 0) / 100;

/** Verified money for each club in a project. */
export function raisedByTeam(donations: Row[], fundraisers: Row[], id: string) {
  const teamOf = new Map(fundraisers.map(f => [f.id, links(f.fields["Linked Team"])[0]]));
  const raised = new Map<string, number>();
  for (const gift of verifiedGifts(donations, id)) {
    const team = teamOf.get(links(gift.fields["Linked Team Project"])[0]);
    if (team) raised.set(team, (raised.get(team) ?? 0) + total([gift]));
  }
  return raised;
}

// ——— Overview ———

export async function getOverview() {
  const [projects, recruitments, participations, donations] = await Promise.all([
    getProjects(), read.recruitments(), read.participations(), read.donations(),
  ]);
  return projects.map(project => {
    const teams = inProject(participations, project.id).filter(t => !t.fields.Cancelled);
    const targeted = inProject(recruitments, project.id).filter(r => !isSignUp(r));
    return {
      ...project,
      targeted: new Set(targeted.map(r => links(r.fields.Team)[0] ?? r.id)).size,
      registered: teams.length,
      kickoffs: teams.filter(t => t.fields["Meeting Completed"]).length,
      fundsSubmitted: teams.filter(t => t.fields["Funds Submitted"]).length,
      verified: total(verifiedGifts(donations, project.id)),
    };
  });
}

// ——— Recruitment ———

export type ClubStatus = "Not contacted" | "Link sent" | "Signed up" | "Registered";
export type SignUp = {
  id: string; applicant: string; email: string; submitted: string; idea: string;
  method: string; goal: number; eventDate: string; teamId: string;
};
export type TargetedClub = {
  id: string; name: string; location: string; liaison: string; status: ClubStatus;
  /** Whether the club has its own sign-up link. */
  targeted: boolean;
  /** False if nobody linked a Team in Airtable yet. Its sign-up link can't work without one. */
  hasTeam: boolean;
  sentOn: string;
  liaisonTerm: string;
  /** Sign-ups waiting for an OK. */
  waiting: SignUp[];
};

async function liaisonNames() {
  const [people, terms] = await Promise.all([read.liaisons(), read.liaisonTerms()]);
  const byId = new Map(people.map(p => [p.id, p]));
  return new Map(terms.map(t => {
    const person = byId.get(links(t.fields.Liaison)[0]);
    return [t.id, {
      personId: person?.id ?? t.id,
      name: str(person?.fields.Name).trim(),
      email: str(person?.fields.Email).trim(),
      division: str(t.fields.Division),
    }];
  }));
}

export async function getClubs(id: string): Promise<TargetedClub[]> {
  const [recruitments, participations, liaisons] = await Promise.all([
    read.recruitments(), read.participations(), liaisonNames(),
  ]);
  const rows = inProject(recruitments, id);
  const registered = new Set(inProject(participations, id).flatMap(p => links(p.fields.Team)));

  const waiting = rows.filter(r => isSignUp(r) && str(r.fields["Recruitment Status"]) === "Pending review");
  const toSignUp = (r: Row): SignUp => ({
    id: r.id,
    applicant: str(r.fields["Applicant Name"]),
    email: str(r.fields["Applicant Email"]),
    submitted: str(r.fields["Submitted Date"]),
    idea: str(r.fields["Fundraiser Idea"]),
    method: str(r.fields["Fundraiser Type"]),
    goal: num(r.fields["Goal Cents"]) / 100,
    eventDate: str(r.fields["Event Date"]),
    teamId: links(r.fields.Team)[0] ?? "",
  });

  const listed = new Set<string>();
  const listedTeams = new Set<string>();
  // If a club is on the list twice, show it once.
  const targeted = rows.filter(r => !isSignUp(r)).filter(r => {
    const team = links(r.fields.Team)[0];
    if (team && listedTeams.has(team)) return false;
    if (team) listedTeams.add(team);
    return true;
  });
  const clubs: TargetedClub[] = targeted.map(r => {
    const team = links(r.fields.Team)[0] ?? "";
    const term = links(r.fields["Liaison Term"])[0] ?? "";
    const mine = waiting.filter(w => team && links(w.fields.Team).includes(team));
    mine.forEach(w => listed.add(w.id));
    const sentOn = str(r.fields["Distribution Date"]);
    return {
      id: r.id,
      name: str(r.fields["Club Name"]) || "Unnamed club",
      location: str(r.fields["Club Location"]),
      liaison: liaisons.get(term)?.name ?? "",
      liaisonTerm: term,
      status: registered.has(team) ? "Registered" : mine.length ? "Signed up" : sentOn ? "Link sent" : "Not contacted",
      targeted: true,
      hasTeam: !!team,
      sentOn,
      waiting: mine.map(toSignUp),
    };
  });

  // Clubs that registered without being on the list.
  const others = [...registered].filter(team => !listedTeams.has(team));
  const names = others.length ? await teamNames(others) : new Map<string, string>();
  for (const team of others) {
    const mine = waiting.filter(w => links(w.fields.Team).includes(team));
    mine.forEach(w => listed.add(w.id));
    clubs.push({
      id: team, name: names.get(team) || "Unknown club", location: "", liaison: "", liaisonTerm: "",
      status: "Registered", targeted: false, hasTeam: true, sentOn: "", waiting: mine.map(toSignUp),
    });
  }

  // Clubs that found us on their own and are waiting for an OK.
  for (const r of waiting) {
    if (listed.has(r.id)) continue;
    clubs.push({
      id: r.id, name: str(r.fields["Club Name"]), location: str(r.fields["Club Location"]),
      liaison: "", liaisonTerm: "", status: "Signed up", targeted: false, hasTeam: true, sentOn: "", waiting: [toSignUp(r)],
    });
  }
  // Anything waiting for an OK comes first.
  return clubs.sort((a, b) => Number(b.waiting.length > 0) - Number(a.waiting.length > 0) || a.name.localeCompare(b.name));
}

/** Every club we know, to match a sign-up that typed its own club name. */
export async function getClubOptions() {
  const teams = await cachedRecords("Teams", { fields: ["Team Name", "City", "State", "Status"] });
  return teams
    .filter(t => !["Archived", "Rejected"].includes(str(t.fields.Status)) && str(t.fields["Team Name"]))
    .map(t => ({
      id: t.id,
      name: str(t.fields["Team Name"]),
      location: [str(t.fields.City), str(t.fields.State)].filter(Boolean).join(", "),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ——— Liaisons ———

export type LiaisonGroup = {
  /** Empty for clubs with no liaison. */
  id: string;
  name: string; email: string; division: string;
  clubs: Pick<TargetedClub, "id" | "name" | "status" | "sentOn" | "hasTeam">[];
};

export async function getLiaisonGroups(id: string): Promise<LiaisonGroup[]> {
  const [clubs, liaisons] = await Promise.all([getClubs(id), liaisonNames()]);
  const groups = new Map<string, LiaisonGroup>();
  for (const club of clubs) {
    if (!club.targeted) continue;
    const liaison = liaisons.get(club.liaisonTerm);
    const key = liaison?.personId ?? "";
    let group = groups.get(key);
    if (!group) {
      group = { id: key, name: liaison?.name ?? "", email: liaison?.email ?? "", division: liaison?.division ?? "", clubs: [] };
      groups.set(key, group);
    }
    group.clubs.push({ id: club.id, name: club.name, status: club.status, sentOn: club.sentOn, hasTeam: club.hasTeam });
  }
  for (const group of groups.values()) group.clubs.sort((a, b) => a.name.localeCompare(b.name));
  // Division 1, 2, 3… with the clubs that have no liaison at the end.
  return [...groups.values()].sort((a, b) =>
    Number(!a.id) - Number(!b.id) || a.division.localeCompare(b.division, "en", { numeric: true }));
}

// ——— Teams, fundraisers and donations ———

/** Names for just the clubs on the page. Loading all 857 takes nine requests. */
export async function teamNames(ids: string[]) {
  const wanted = [...new Set(ids.filter(id => /^rec[a-zA-Z0-9]{14}$/.test(id)))].sort();
  const groups: string[][] = [];
  for (let i = 0; i < wanted.length; i += 100) groups.push(wanted.slice(i, i + 100));
  const rows = await Promise.all(groups.map(group => cachedRecords("Teams", {
    filterByFormula: `OR(${group.map(id => `RECORD_ID()='${id}'`).join(",")})`,
    fields: ["Team Name"],
  })));
  return new Map(rows.flat().map(t => [t.id, str(t.fields["Team Name"])]));
}

export type Team = {
  id: string; name: string; captains: string[]; emails: string[]; registered: string;
  kickoffBooked: string; kickoffDone: string; fundsSubmitted: string;
  raised: number; reported: number; goal: number; idea: string; method: string; eventDate: string;
  /** The club's public page. `code` is empty until its Givebutter form is made. */
  page: { slug: string; code: string } | null;
  results: Results | null;
  requests: Requests;
};

export async function getTeams(id: string): Promise<Team[]> {
  const [participations, fundraisers, donations, captains, terms] = await Promise.all([
    read.participations(), read.fundraisers(), read.donations(), read.captains(), read.captainTerms(),
  ]);
  const teams = inProject(participations, id);
  const names = await teamNames(teams.flatMap(t => links(t.fields.Team)));
  const raised = raisedByTeam(donations, fundraisers, id);
  const people = new Map(captains.map(c => [c.id, { name: str(c.fields.Name).trim(), email: str(c.fields.Email).trim() }]));

  return teams.map(t => {
    const team = links(t.fields.Team)[0] ?? "";
    const own = terms.filter(h => links(h.fields.Team).includes(team) &&
      str(h.fields["Access Status"]).toLowerCase() === "approved");
    return {
      id: t.id,
      name: names.get(team) || "Unknown club",
      captains: [...new Set(own.flatMap(h => links(h.fields.Captain)).map(c => people.get(c)?.name ?? "").filter(Boolean))],
      emails: [...new Set(own.flatMap(h => links(h.fields.Captain)).map(c => people.get(c)?.email ?? "").filter(Boolean))],
      registered: str(t.fields["Registered Date"]),
      kickoffBooked: str(t.fields["Meeting Scheduled"]),
      kickoffDone: str(t.fields["Meeting Completed"]),
      fundsSubmitted: str(t.fields["Funds Submitted"]),
      raised: raised.get(team) ?? 0,
      reported: num(t.fields["Reported Cents"]) / 100,
      goal: num(t.fields["Goal Cents"]) / 100,
      idea: str(t.fields["Fundraiser Idea"]),
      method: str(t.fields["Fundraiser Type"]),
      eventDate: str(t.fields["Event Date"]),
      page: pageFor(t, fundraisers),
      results: resultsFor(t, fundraisers),
      requests: requestsFor(t.fields),
    };
  // Cancelled clubs go to the end.
  }).sort((a, b) => Number(!!a.requests.cancelled) - Number(!!b.requests.cancelled) || a.name.localeCompare(b.name));
}

/** Clubs waiting to hear from us, oldest first. */
export async function getWaitingClubs() {
  const ids = new Set((await read.participations())
    .filter(p => { const r = requestsFor(p.fields); return r.help || r.cancel; })
    .flatMap(p => links(p.fields.Project)));
  const teams = (await Promise.all([...ids].map(getTeams))).flat();
  const since = (t: Team) => [t.requests.help?.askedOn, t.requests.cancel?.askedOn].filter(Boolean).sort()[0] ?? "";
  return teams.filter(since).sort((a, b) => since(a).localeCompare(since(b)) || a.name.localeCompare(b.name));
}

/** One team in any project, with its project's name. */
export async function getTeam(teamId: string) {
  const row = (await read.participations()).find(p => p.id === teamId);
  const project = links(row?.fields.Project)[0];
  if (!project) return null;
  const [teams, projects] = await Promise.all([getTeams(project), getProjects()]);
  const team = teams.find(t => t.id === teamId);
  return team ? { team, project: projects.find(p => p.id === project) } : null;
}

/** Each registered club's fundraiser, plus fundraiser pages for clubs that haven't registered. */
export async function getFundraisers(id: string) {
  const [teams, participations, fundraisers, donations] = await Promise.all([
    getTeams(id), read.participations(), read.fundraisers(), read.donations(),
  ]);
  const raised = raisedByTeam(donations, fundraisers, id);
  const registered = new Set(inProject(participations, id).flatMap(p => links(p.fields.Team)));
  const others = inProject(fundraisers, id, "Linked Project")
    .filter(f => !registered.has(links(f.fields["Linked Team"])[0]))
    .map(f => ({
      id: f.id,
      teamId: "",
      club: str(f.fields.Name) || "Unnamed fundraiser",
      idea: str(f.fields["Fundraiser Idea"]),
      method: str(f.fields["Fundraiser Type"]),
      date: str(f.fields["Fundraiser Date"]) || str(f.fields["Preferred Date"]),
      goal: num(f.fields["Fundraising Goal"]),
      raised: raised.get(links(f.fields["Linked Team"])[0]) ?? 0,
      page: null,
    }));
  return [
    ...teams.filter(t => !t.requests.cancelled).map(t => ({
      id: t.id, teamId: t.id, club: t.name, idea: t.idea, method: t.method, date: t.eventDate, goal: t.goal, raised: t.raised,
      page: t.page,
    })),
    ...others,
  ].sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999") || a.club.localeCompare(b.club));
}

export async function getDonations(id: string) {
  const [donations, fundraisers] = await Promise.all([read.donations(), read.fundraisers()]);
  const names = new Map(fundraisers.map(f => [f.id, str(f.fields.Name)]));
  const seen = new Set<string>();
  return inProject(donations, id, "Linked Project").filter(d => {
    // A gift saved twice counts once, so it shows once.
    const transaction = str(d.fields["Givebutter Transaction ID"]);
    if (transaction && seen.has(transaction)) return false;
    seen.add(transaction);
    return true;
  }).map(d => ({
    id: d.id,
    donor: str(d.fields["Donor Name"]).trim() || "Anonymous",
    fundraiser: names.get(links(d.fields["Linked Team Project"])[0]) ?? "",
    amount: num(d.fields.Value),
    date: str(d.fields["Donation Date"]),
    status: d.fields["Refunded At"] ? "Refunded" : str(d.fields.Status),
  })).sort((a, b) => b.date.localeCompare(a.date));
}

// ——— Chats ———

/** Regional group chats, this school year's first. */
export async function getChats() {
  return (await read.chats())
    .filter(c => str(c.fields.Name).trim())
    .map(c => ({
      id: c.id,
      name: str(c.fields.Name).trim(),
      region: str(c.fields.Region).trim(),
      year: str(c.fields["School Year"]).trim(),
      link: httpsUrl(c.fields.Link),
      notes: str(c.fields.Notes).trim(),
    }))
    .sort((a, b) => b.year.localeCompare(a.year) || a.name.localeCompare(b.name));
}
