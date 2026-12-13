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
