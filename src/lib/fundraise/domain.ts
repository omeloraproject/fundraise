/** Pure rules shared by importers, the portal and reconciliation jobs. Money is integer minor units. */
export const phase2 = { key: 'computer-lab-2027', start: '2026-12-15', deadline: '2027-02-28', clubTarget: 100, goalCents: 2_000_000, currency: 'USD' } as const;
export const methods = ['donation', 'ticketed-event', 'product-sale', 'offline', 'hybrid'] as const;
export type Method = typeof methods[number];
export type Evidence = { url: string; observedOn: string; occurredOn?: string; claim: string };
export type CaptainTerm = { captainId: string; teamId: string; email: string; start: string | null; end: string | null; access: 'unverified' | 'approved' | 'revoked' };
export type AdvisorTerm = { advisorId: string; teamId: string; email: string; start: string | null; end: string | null; access: 'unverified' | 'approved' | 'revoked' };
export const participationKey = (campaignId: string, teamId: string) => JSON.stringify([campaignId, teamId]);
export const normalizeEmail = (email: string) => email.trim().toLowerCase();
export function canEdit(verifiedEmail: string | null, teamId: string, terms: CaptainTerm[], now: string) {
  return !!verifiedEmail && terms.some(t => t.teamId === teamId && normalizeEmail(t.email) === normalizeEmail(verifiedEmail) && t.access === 'approved' && t.start !== null && t.start <= now && (t.end === null || t.end > now));
}
export function canAccessTeam(verifiedEmail: string | null, teamId: string, captainTerms: CaptainTerm[], advisorTerms: AdvisorTerm[], now: string) {
  if (!verifiedEmail) return false;
  return canEdit(verifiedEmail, teamId, captainTerms, now) || advisorTerms.some(t => t.teamId === teamId && normalizeEmail(t.email) === normalizeEmail(verifiedEmail) && t.access === 'approved' && t.start !== null && t.start <= now && (t.end === null || t.end > now));
}
/** Must run inside the same database transaction/lock as the write, never as a standalone preflight. */
export function assertCaptainCapacity(terms: CaptainTerm[], teamId: string, captainId: string, now: string) {
  const active = new Set(terms.filter(t => t.teamId === teamId && t.access === 'approved' && t.start !== null && t.start <= now && (!t.end || t.end > now)).map(t => t.captainId));
  if (!active.has(captainId) && active.size >= 5) throw new Error('This team already has five active captains');
}
export function cents(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new Error('Amount must be nonnegative integer cents');
  return value;
}
export type Contribution = { key: string; campaignId: string; teamId: string; currency: string; mode: 'test' | 'live'; status: 'pending' | 'verified' | 'failed'; grossCents: number; refundCents: number; feeCents: number; offlineReportKey?: string };
export type Allocation = { contributionKey: string; projectId: string; amountCents: number };
export function verifiedTotals(rows: Contribution[], campaignId: string, currency = 'USD') {
  const unique = new Map<string, Contribution>();
  for (const row of rows) {
    for (const amount of [row.grossCents, row.refundCents, row.feeCents]) cents(amount);
    if (row.refundCents > row.grossCents) throw new Error('Refund exceeds gross');
    const existing = unique.get(row.key);
    if (existing && JSON.stringify(existing) !== JSON.stringify(row)) throw new Error('Conflicting transaction snapshots require reconciliation');
    unique.set(row.key, row);
  }
  let receivedCents = 0, feeCents = 0;
  for (const r of unique.values()) if (r.campaignId === campaignId && r.currency === currency && r.mode === 'live' && r.status === 'verified') {
    receivedCents += r.grossCents - r.refundCents; feeCents += r.feeCents;
  }
  // Offline reports and allocations are deliberately not inputs to revenue.
  return { receivedCents, feeCents, netCents: receivedCents - feeCents };
}
export function validateAllocations(contribution: Contribution, rows: Allocation[]) {
  if (contribution.status !== 'verified' || contribution.mode !== 'live') throw new Error('Only verified live receipts can be allocated');
  const seen = new Set<string>(); let sum = 0;
  for (const r of rows) {
    if (r.contributionKey !== contribution.key || seen.has(r.projectId)) throw new Error('Invalid or duplicate allocation');
    seen.add(r.projectId); sum += cents(r.amountCents);
  }
  if (sum > cents(contribution.grossCents) - cents(contribution.refundCents) - cents(contribution.feeCents)) throw new Error('Allocation exceeds net funds');
  return sum;
}
export function conversion(registered: number, denominator: number | null) {
  if (denominator === null || denominator === 0) return null;
  if (registered < 0 || denominator < registered) throw new Error('Invalid conversion denominator');
  return registered / denominator;
}
export function validateFundraiser(input: { idea: string; method: string; goalCents: number; eventDate: string | null }) {
  if (!input.idea.trim() || input.idea.length > 2000) throw new Error('Provide an idea of 1–2000 characters');
  if (!(methods as readonly string[]).includes(input.method)) throw new Error('Unknown fundraising method');
  cents(input.goalCents);
  if (input.eventDate && (!/^\d{4}-\d{2}-\d{2}$/.test(input.eventDate) || Number.isNaN(Date.parse(input.eventDate)) || new Date(input.eventDate).toISOString().slice(0, 10) !== input.eventDate || input.eventDate < phase2.start || input.eventDate > phase2.deadline)) throw new Error('Event must fall within the campaign dates');
  return { ...input, idea: input.idea.trim(), method: input.method as Method };
}
export type Prospect = { id: string; name: string; previousPartner: boolean; organization: string; excluded: boolean; evidence: Evidence[] };
export function activityTier(evidence: Evidence[], asOf: string) {
  const limit = Date.parse(asOf) - 180 * 86400_000;
  const recent = evidence.filter(e => /^https:\/\//.test(e.url) && e.claim.trim() && e.occurredOn && Date.parse(e.observedOn) <= Date.parse(asOf) && Date.parse(e.occurredOn) >= limit && Date.parse(e.occurredOn) <= Date.parse(asOf));
  return recent.length >= 2 ? 'active' : recent.length === 1 ? 'some evidence' : 'unknown';
}
export function selectProspects(rows: Prospect[], count: number, asOf: string) {
  const unique = new Map<string, Prospect>();
  for (const row of rows) { if (unique.has(row.id)) throw new Error('Duplicate prospect ID'); unique.set(row.id, row); }
  const org = (r: Prospect) => ['Key Club', 'UNICEF'].includes(r.organization) ? 2 : ['Circle K', 'Interact', 'Rotaract', 'Red Cross'].includes(r.organization) ? 1 : 0;
  const score = (r: Prospect) => activityTier(r.evidence, asOf) === 'active' ? 2 : activityTier(r.evidence, asOf) === 'some evidence' ? 1 : 0;
  return [...unique.values()].filter(r => !r.excluded).sort((a,b) => Number(b.previousPartner)-Number(a.previousPartner) || score(b)-score(a) || org(b)-org(a) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)).slice(0,count);
}
export function verifiedLiaisonMatch(match: { organization: string; district: string; division: string | null; termStart: string | null; termEnd: string | null; evidence: Evidence[] }, asOf: string) {
  return !!match.organization && !!match.district && !!match.termStart && !!match.termEnd && match.termStart <= asOf && match.termEnd >= asOf && match.evidence.some(e => /^https:\/\//.test(e.url) && e.claim.trim() && e.observedOn <= asOf && Date.parse(e.observedOn) >= Date.parse(asOf)-90*86400_000);
}
