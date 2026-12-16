# Final integration checks

## Givebutter
Every registered club gets a public page at /give/{club-name} with its own Givebutter form. Fundraise makes the form when the club gets in, and saves its ID and code on the club's Team Fundraisers record. The form says whose gift it is, so donors can't change that. Clubs send in money they collected through the same form.

Set GIVEBUTTER_API_KEY and GIVEBUTTER_WEBHOOK_SECRET, and point a Givebutter webhook at /api/givebutter/webhook for transaction.succeeded and refund.created. A gift counts only after the webhook arrives and Givebutter's API confirms it.

The form takes donations only. For ticket or product sales, make that campaign in Givebutter and paste its ID and code into the Team Fundraisers record.

Before launch, make one real gift on a club page. Check that the form loads, the gift shows in Donations under the right club, and a refund takes it back off.

## Database
The added migration creates Auth.js tables on fresh databases. Existing development databases created with db push must be baselined only after verifying schema equivalence and confirming the database is Fundraise, not Bridge. Read-only check:

    npx dotenv-cli -e .env.local -- npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --exit-code

Only if the diff is empty, after backup and confirming the target, mark the new migration applied on that existing database:

    npx dotenv-cli -e .env.local -- npx prisma migrate resolve --applied 20261213010000_auth_tables

Do not baseline a fresh database; use migrate deploy there. Test on a disposable database before production. Never reset the existing database.

## Approval
A club that signs up through its own link (/join/…) gets in right away. Only its first captain does; anyone after that, and every sign-up without a link, waits in Recruitment for an admin's OK. Links work only while the project's Registration Open box is checked in Airtable. Test a new club, existing club, duplicate name, retry, rejection and captain capacity. New club location remains in the recruitment record for staff review. New clubs are created only on explicit administrator selection and affiliation confirmation. Airtable writes are not atomic; reconcile partial failures before retrying or rejecting.
