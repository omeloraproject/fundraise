import { PageHeader, ReviewPage, SectionCard, SectionTitle } from '@omelora/sunrise';
import { captainsOf } from '@/lib/fundraise/access';
import { pendingInvites } from '@/lib/fundraise/invites';
import { portalData } from '@/lib/fundraise/portal-data';
import { CopyLink } from '../invite/copy-link';
import { InviteForm } from './InviteForm';

export default async function TeamPage() {
  const teams = await portalData();
  const [captains, invites] = await Promise.all([
    Promise.all(teams.map(t => captainsOf(t.id))),
    // Only captains see invite links.
    Promise.all(teams.map(t => t.editable ? pendingInvites(t.id) : [])),
  ]);

  return (
    <ReviewPage width="md">
      <PageHeader title="My Team" />
      {teams.map((team, i) => (
        <SectionCard key={team.id}>
          <SectionTitle>{team.name}</SectionTitle>
          <p className="mt-1 text-sm text-muted-foreground">{captains[i].length} of 5 captain spots filled</p>
          <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
            {captains[i].map(({ id, name }) => (
              <li key={id} className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-foreground">
                <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-medium text-link">{name[0].toUpperCase()}</span>
                {name}
              </li>
            ))}
          </ul>
          {invites[i].length ? (
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-foreground">Invited, not in yet</h3>
              <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                {invites[i].map(invite => (
                  <li key={invite.id} className="px-4 py-3">
                    <p className="text-sm font-medium text-foreground">{invite.name}</p>
                    {invite.path ? <div className="mt-2"><CopyLink path={invite.path} label={`${invite.name}'s link`} /></div> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {team.editable && team.participation.length === 1 && captains[i].length < 5 ? <InviteForm teamId={team.id} /> : null}
        </SectionCard>
      ))}
    </ReviewPage>
  );
}
