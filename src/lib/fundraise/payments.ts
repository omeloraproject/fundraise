import { createHmac, timingSafeEqual } from 'node:crypto';
/** Fundraise Up raw-body verification, including overlapping signatures during secret rotation. */
export function verifySignature(raw: string, header: string, secret: string, nowSeconds = Math.floor(Date.now()/1000)) {
  if (!secret) return false;
  const parts = header.split(',').map(s => s.trim().split('='));
  const timestamps = parts.filter(([k]) => k === 't');
  if (timestamps.length !== 1 || !/^\d+$/.test(timestamps[0][1] || '')) return false;
  const timestamp = timestamps[0][1];
  if (Math.abs(Number(timestamp)-nowSeconds) > 300) return false;
  const expected = createHmac('sha256',secret).update(`${timestamp}.${raw}`).digest();
  return parts.filter(([k,v]) => k === 'v1' && /^[a-f0-9]{64}$/i.test(v || '')).some(([,v]) => timingSafeEqual(expected,Buffer.from(v,'hex')));
}
/** Identity includes mode and provider to keep sandbox transactions out of live totals. */
export function transactionKey(provider: string, mode: 'test' | 'live', transactionId: string) {
  if (!provider || !transactionId) throw new Error('Missing transaction identity');
  return JSON.stringify([provider,mode,transactionId]);
}
/** No checkout or payment creation calls are made by this module. */
export const capabilities = {
  donations: 'sandbox configuration required',
  ticketedEvents: 'campaign-based registration supported; inventory and fulfillment need separate design',
  productSales: 'not enabled; provider and fulfillment review required',
  offline: 'report separately, reconcile the remittance once',
} as const;
