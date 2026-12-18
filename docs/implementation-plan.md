# Fundraise Phase 2 implementation plan

Source: full Notion specification, read December 12, 2026. Campaign: January 1–February 28, 2027; 100 clubs; USD 20,000.

1. P0: Audit Fundraise, Bridge, Sunrise, Forms and the live Airtable base. Preserve uncommitted work and all legacy records.
2. P0: Add Campaigns, Teams History, Captains/History, Liaisons/History, Advisors/History, Contributions, Allocations and Recruitment. Keep Contacts as provenance and Outreach as event history, enriching both with links. Use deterministic import keys. Imported roles never grant access.
3. P0: Reconcile Phase 1 as one campaign. Stage confirmed participation, projections and unknown dates separately; do not invent received funds or beneficiary allocation. Keep contact data exclusively in restricted Airtable.
4. P1: Select a provisional recruitment queue from existing teams, prioritizing partners. Preserve unknown activity, require current evidence for liaison matches, and never send outreach. Only 273 records are labeled Key Club/UNICEF; document any expansion needed for 300.
5. P1: Implement tested domain validation: five approved captains, history, deduplication, separate estimates/reports/verified contributions and allocations. Reuse Bridge Auth.js/Prisma/Resend design; require database transactions for concurrent registrations.
6. P1: Reuse Sunrise controls and Bridge volunteer layout for campaign and portal screens. Keep unfinished functionality visibly gated.
7. P1: Research Fundraise Up documentation; implement test-only integration primitives and reconciliation. Never interpret client checkout callbacks as proof of payment.
8. P2: Finish authenticated registration, captain invitations, portal editing, secure fund submission, dashboard and poster downloads after foundational validation.
9. P2: Roll out Claims → Sign Ups through table-ID compatibility updates in Bridge and omelora.org before renaming the live table. No production deploy authorized. Review People → Members separately.

Verification: unit tests for accounting, registration/authorization, evidence freshness and migration idempotence; TypeScript, lint and production build without migrations or live transactions. Commit logical milestones; keep a repository development log suitable for GitHub.

## Registration transaction decision

A new Postgres reservation row serializes concurrent requests for each team/campaign. The Airtable participation and captain history writes happen while the database row is locked. Airtable and Postgres have no shared transaction, so each Airtable row uses a deterministic key and retries reconcile partial writes. Migration is additive and is not deployed by this branch.

## December 13 implementation checkpoint

Implemented: Bridge-pattern magic-link sign-in, restricted portal shell, existing-team registration with a Postgres row lock and deterministic Airtable participation/captain-history keys, pending captain approval, five-captain cap across pending and approved terms, and a protected internal campaign overview. TypeScript, lint, 15 domain tests and local production build pass. No live credentials, migrations, payments or outreach were used.

Remaining before pilot: replace the manual Airtable team ID entry with a club picker; stage test database and run end-to-end registration/authentication retries; create advisor approval and captain invitation UI; add campaign referral attribution, activity evidence and 300-club selection; reconcile Phase 1 with source records; complete portal editing, poster downloads, payment submission and admin liaison/exception details; configure Fundraise Up sandbox/webhook and check remittance rules. Registration creates pending rows but cannot grant access until an administrator approves history records. The supplied office-hours recurrence should be checked in Google Calendar.
