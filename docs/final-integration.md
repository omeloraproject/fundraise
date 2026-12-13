# Final integration checks

## Givebutter
For each ticketed event or product fundraiser, configure the dedicated campaign in Givebutter, including ticket types, prices, availability and fulfillment. Use its hosted campaign URL in GIVEBUTTER_CLUB_CAMPAIGNS. The public page routes buyers to that hosted checkout. Product inventory and ticket fulfillment are not managed in Fundraise. Do not use a donation-only campaign for sales. Confirm a test transaction, its campaign ID, amount units, Airtable attribution, duplicate webhook delivery and refund before launch.

## Database
The added migration creates Auth.js tables on fresh databases. Existing development databases created with db push must be baselined only after verifying schema equivalence and confirming the database is Fundraise, not Bridge. Read-only check:

    npx dotenv-cli -e .env.local -- npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --exit-code

Only if the diff is empty, after backup and confirming the target, mark the new migration applied on that existing database:

    npx dotenv-cli -e .env.local -- npx prisma migrate resolve --applied 20261213010000_auth_tables

Do not baseline a fresh database; use migrate deploy there. Test on a disposable database before production. Never reset the existing database.

## Approval
Keep FUNDRAISE_ENABLE_APPROVALS disabled until testing. Test a new club, existing club, duplicate name, retry, rejection and captain capacity. New club location remains in the recruitment record for staff review. New clubs are created only on explicit administrator selection and affiliation confirmation. Airtable writes are not atomic; reconcile partial failures before retrying or rejecting.
