import 'server-only';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { teamAccess } from './access';
import { teamNames, verifiedGifts } from './admin-data';
import { pageFor, resultsFor, rowsFor } from './fundraiser-rows';
import { links, projectId, str } from './project-data';
import { requestsFor } from './requests';
import { read } from './tables';

/**
 * The signed-in person's clubs in the current project.
 * Pass `fresh` before saving anything, so access is checked right then.
 */
export async function portalData({ fresh = false } = {}) {
  const email = (await auth())?.user?.email?.trim().toLowerCase();
  if (!email) redirect('/signin');

  const [access, history, fundraisers, donations] = await Promise.all([
    teamAccess(email, { fresh }), read.participations(), read.fundraisers(), read.donations(),
  ]);
  if (!access.ids.length) redirect('/workspace');

  const names = await teamNames(access.ids);
  const gifts = verifiedGifts(donations, projectId());
  return access.ids.filter(id => names.has(id)).map(id => {
    const own = fundraisers.filter(f => links(f.fields['Linked Team']).includes(id) && links(f.fields['Linked Project']).includes(projectId())).map(f => f.id);
    const participation = history.filter(h => links(h.fields.Team).includes(id) && links(h.fields.Project).includes(projectId()));
    const requests = requestsFor(participation.length === 1 ? participation[0].fields : {});
    return {
      id,
      name: str(names.get(id)),
      participation,
      /** The club's public page, once it has one. */
      page: participation.length === 1 ? pageFor(participation[0], fundraisers) : null,
      /** The Team Fundraisers record, and what they told us after the event. */
      fundraiserId: participation.length === 1 ? rowsFor(participation[0], fundraisers)[0]?.id ?? '' : '',
      results: participation.length === 1 ? resultsFor(participation[0], fundraisers) : null,
      /** What they've asked us for, and whether the fundraiser is cancelled. */
      requests,
      /** They're a captain. Advisors can only look. */
      canEdit: access.editable.includes(id),
      /** Nothing can change once the fundraiser is cancelled. */
      editable: access.editable.includes(id) && !requests.cancelled,
      verified: gifts
        .filter(d => links(d.fields['Linked Team Project']).length === 1 && own.includes(links(d.fields['Linked Team Project'])[0]))
        .reduce((sum, d) => sum + (typeof d.fields.Value === 'number' ? d.fields.Value : 0), 0),
    };
  });
}
