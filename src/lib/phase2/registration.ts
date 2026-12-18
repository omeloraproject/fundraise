import { assertCaptainCapacity, participationKey, validateFundraiser, type CaptainTerm } from './domain.ts';

export type Registration = {
  campaignId: string; teamId: string; captainId: string; captainEmail: string;
  idea: string; method: string; goalCents: number; eventDate: string | null;
  referralLiaisonTermId?: string;
};
export type Participation = { key: string; id: string; campaignId: string; teamId: string };

/** Pure registration decision. Caller must lock the participation and captain keys before applying writes. */
export function planRegistration(input: Registration, existing: Participation[], terms: CaptainTerm[], now: string) {
  if (!/^rec[a-zA-Z0-9]{14}$/.test(input.campaignId) || !/^rec[a-zA-Z0-9]{14}$/.test(input.teamId) || !/^rec[a-zA-Z0-9]{14}$/.test(input.captainId)) throw new Error('Invalid record reference');
  const email = input.captainEmail.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Invalid captain email');
  assertCaptainCapacity(terms, input.teamId, input.captainId, now);
  const fundraiser = validateFundraiser(input);
  const key = participationKey(input.campaignId, input.teamId);
  const matches = existing.filter(p => p.key === key || (p.campaignId === input.campaignId && p.teamId === input.teamId));
  if (matches.length > 1) throw new Error('Duplicate participation requires reconciliation');
  const existingTerm = terms.find(t => t.captainId === input.captainId && t.teamId === input.teamId && t.start !== null && (!t.end || t.end > now));
  if (existingTerm && existingTerm.email !== email) throw new Error('Captain email mismatch');
  return {
    participationKey: key,
    participationId: matches[0]?.id ?? null,
    createParticipation: matches.length === 0,
    createCaptainTerm: !existingTerm,
    captainAccessStatus: 'unverified' as const,
    referralLiaisonTermId: input.referralLiaisonTermId ?? null,
    fundraiser,
  };
}
