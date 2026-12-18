import 'server-only';
import { listAllRecords, recentRecords } from '@/lib/airtable';
import { canAccessTeam, canEdit, type AdvisorTerm, type CaptainTerm } from './domain';

type Row = { id: string; fields: Record<string, unknown> };
const links = (v: unknown): string[] => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
const value = (v: unknown): string => typeof v === 'string' ? v : '';

const ACCESS_TABLES = {
  captains: ['Captains', { fields: ['Name', 'Email'] }],
  advisors: ['Advisors', { fields: ['Email'] }],
  captainHistory: ['Captains History', {
    filterByFormula: "LOWER({Access Status})='approved'", fields: ['Captain', 'Team', 'Start Date', 'End Date', 'Access Status'],
  }],
  advisorHistory: ['Advisors History', {
    filterByFormula: "LOWER({Verification})='approved'", fields: ['Advisor', 'Team', 'Start Date', 'End Date', 'Verification'],
  }],
} satisfies Record<string, [string, { fields: string[]; filterByFormula?: string }]>;

const accessRows = (name: keyof typeof ACCESS_TABLES, fresh: boolean): Promise<Row[]> => {
  const [table, options] = ACCESS_TABLES[name];
  return fresh ? listAllRecords<Record<string, unknown>>(table, options) : recentRecords(table, options);
};

export async function accessibleTeams(email: string): Promise<string[]> {
  return (await teamAccess(email)).ids;
}

/** Every club that has a captain right now. */
export async function teamsWithCaptains(now = new Date().toISOString().slice(0,10)) {
  const terms = await accessRows('captainHistory', false);
  return new Set(terms.filter(t => value(t.fields['Start Date']) && value(t.fields['Start Date']) <= now &&
    (!value(t.fields['End Date']) || value(t.fields['End Date']) > now)).flatMap(t => links(t.fields.Team)));
}

/** Each club's captains right now. */
export async function captainsOf(teamId: string, now = new Date().toISOString().slice(0,10)) {
  const [people, terms] = await Promise.all([accessRows('captains', false), accessRows('captainHistory', false)]);
  const ids = new Set(terms.filter(t => links(t.fields.Team).includes(teamId) &&
    value(t.fields['Start Date']) && value(t.fields['Start Date']) <= now &&
    (!value(t.fields['End Date']) || value(t.fields['End Date']) > now)).flatMap(t => links(t.fields.Captain)));
  return people.filter(p => ids.has(p.id)).map(p => ({ id: p.id, name: value(p.fields.Name) || 'Captain' }));
}

/**
 * The teams someone can see, and the ones they can edit. Pages use a copy that is
 * at most a minute old. Anything that saves a change must pass `fresh`, so someone
 * whose access was taken away can't change a thing from that moment on.
 */
export async function teamAccess(email: string, { fresh = false, now = new Date().toISOString().slice(0,10) } = {}): Promise<{ ids: string[]; editable: string[] }> {
  const [captains, advisors, captainHistory, advisorHistory] = await Promise.all([
    accessRows('captains', fresh), accessRows('advisors', fresh), accessRows('captainHistory', fresh), accessRows('advisorHistory', fresh),
  ]);
  const normalized = email.trim().toLowerCase();
  const captainEmails = new Map(captains.map((r: Row) => [r.id, value(r.fields.Email).trim().toLowerCase()]));
  const advisorEmails = new Map(advisors.map((r: Row) => [r.id, value(r.fields.Email).trim().toLowerCase()]));
  const captainTerms: CaptainTerm[] = captainHistory.flatMap((r: Row) => links(r.fields.Captain).flatMap(captainId => links(r.fields.Team).map(teamId => ({
    captainId, teamId, email: captainEmails.get(captainId) || '', start: value(r.fields['Start Date']) || null,
    end: value(r.fields['End Date']) || null, access: value(r.fields['Access Status']).toLowerCase() === 'approved' ? 'approved' as const : 'unverified' as const,
  }))));
  const advisorTerms: AdvisorTerm[] = advisorHistory.flatMap((r: Row) => links(r.fields.Advisor).flatMap(advisorId => links(r.fields.Team).map(teamId => ({
    advisorId, teamId, email: advisorEmails.get(advisorId) || '', start: value(r.fields['Start Date']) || null,
    end: value(r.fields['End Date']) || null, access: value(r.fields.Verification).toLowerCase() === 'approved' ? 'approved' as const : 'unverified' as const,
  }))));
  const teamIds = new Set([...captainTerms.map(t => t.teamId), ...advisorTerms.map(t => t.teamId)]);
  return {
    ids: [...teamIds].filter(teamId => canAccessTeam(normalized, teamId, captainTerms, advisorTerms, now)),
    editable: [...teamIds].filter(teamId => canEdit(normalized, teamId, captainTerms, now)),
  };
}
