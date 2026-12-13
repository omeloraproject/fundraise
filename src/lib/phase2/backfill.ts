export type LegacyContact = { id: string; name: string; role: string; notes?: string; teamIds: string[] };
export function classifyContact(c: LegacyContact) {
  if (/\s(?:&|\/|and)\s|;/.test(c.name)) return { kind: 'review', reason: 'Multiple people in one source record' } as const;
  if (c.role === 'Advisor') return { kind: 'advisor', reason: 'Reported advisor role' } as const;
  if (/division contact/i.test(c.notes || '')) return { kind: 'liaison', reason: 'Reported coordination; official title unverified' } as const;
  if (c.role === 'President' || /Role: (VP|Secretary|President)/i.test(c.notes || '')) return { kind: 'captain', reason: 'Reported officer role; no access granted' } as const;
  return { kind: 'review', reason: 'Role unknown' } as const;
}
export function importKey(sourceTable: string, sourceId: string, teamId?: string) { return JSON.stringify([sourceTable,sourceId,teamId || null]); }
export function contacted(event: string, date: string | null) { return event !== 'researched' && !!date && ['DM sent','replied','follow-up','call held','call booked','group chat'].includes(event); }
/** Re-running an import preserves existing edits; conflicts are review items, never overwrites. */
export function planImport<T extends { key: string }>(incoming: T[], existing: T[]) {
  const known = new Map(existing.map(r=>[r.key,r]));
  const create: T[] = [], conflicts: string[] = []; const seen = new Set<string>();
  for (const row of incoming) {
    if (seen.has(row.key)) throw new Error('Duplicate source import key'); seen.add(row.key);
    const old = known.get(row.key);
    if (!old) create.push(row); else if (JSON.stringify(old) !== JSON.stringify(row)) conflicts.push(row.key);
  }
  return { create, conflicts };
}
