import 'server-only';
import { listAllRecords } from '@/lib/airtable';
import { canAccessTeam, type AdvisorTerm, type CaptainTerm } from './domain';

type Row = { id: string; fields: Record<string, unknown> };
const links = (v: unknown): string[] => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
const value = (v: unknown): string => typeof v === 'string' ? v : '';

/** Read current access on each request; a JWT never becomes the authority for team edits. */
export async function accessibleTeams(email: string, now = new Date().toISOString().slice(0,10)): Promise<string[]> {
  const [captains, advisors, captainHistory, advisorHistory] = await Promise.all([
    listAllRecords<Record<string, unknown>>('Captains'),
    listAllRecords<Record<string, unknown>>('Advisors'),
    listAllRecords<Record<string, unknown>>('Captains History'),
    listAllRecords<Record<string, unknown>>('Advisors History'),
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
  return [...teamIds].filter(teamId => canAccessTeam(normalized, teamId, captainTerms, advisorTerms, now));
}
