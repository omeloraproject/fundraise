import 'server-only';

import { createHash } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import {
  createRecord,
  getRecord,
  listAllRecords,
  escapeFormulaString,
  updateRecord,
} from '@/lib/airtable';
import { approveSignUp } from './approval-service';
import { openPageSoon } from './club-pages';
import { clubFromLink } from './club-invite';
import { projectId, today } from './project-data';
import { sendWelcomeSoon } from './welcome-email';

type Fields = Record<string, unknown>;

const str = (v: unknown) =>
  typeof v === 'string' ? v.trim() : '';

const links = (v: unknown): string[] =>
  Array.isArray(v)
    ? v.filter((x): x is string => typeof x === 'string')
    : [];

const normalize = (s: string) =>
  s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Save a sign-up. Returns true if the club is in, false if it's waiting for an OK. */
export async function submitRecruitment(
  form: FormData,
  verifiedEmail: string,
  clubCode = "",
  campaignId = projectId()
): Promise<boolean> {
  // The link decides the club. What the form says doesn't matter then.
  const invited = clubCode ? await clubFromLink(clubCode) : null;
  if (clubCode && invited?.projectId !== campaignId) {
    throw new Error('This sign-up link is not valid');
  }

  const email = normalize(verifiedEmail);
  const applicant = str(form.get('name'));
  const teamId = invited?.teamId ?? str(form.get('teamId'));
  const idea = str(form.get('idea'));
  const method = str(form.get('method'));
  const eventDate = str(form.get('eventDate'));
  const goal = Math.round(Number(form.get('goal') || 0) * 100);

  if (!email || !applicant || applicant.length > 120) {
    throw new Error('Valid applicant details required');
  }

  if (!idea || idea.length > 2000) {
    throw new Error('Valid fundraiser idea required');
  }

  if (!Number.isSafeInteger(goal) || goal < 0 || goal > 100000000) {
    throw new Error('Invalid fundraising goal');
  }

  if (![
    'donation', 'ticketed-event', 'product-sale',
    'offline', 'hybrid'
  ].includes(method)) {
    throw new Error('Invalid fundraiser method');
  }

  const project = await getRecord<Fields>('Projects', campaignId);

  if (!project || project.fields['Registration Open'] !== true) {
    throw new Error('Project registration is closed');
  }

  const start = str(project.fields['Campaign Start']);
  const end = str(project.fields['Campaign End']);

  if (eventDate && (
    !/^\d{4}-\d{2}-\d{2}$/.test(eventDate) ||
    Number.isNaN(Date.parse(eventDate)) ||
    new Date(eventDate).toISOString().slice(0, 10) !== eventDate ||
    (start && eventDate < start) ||
    (end && eventDate > end)
  )) {
    throw new Error('Event date is outside the project period');
  }

  const team = teamId === 'new'
    ? null
    : await getRecord<Fields>('Teams', teamId);

  if (teamId !== 'new' && (
    !team ||
    ['Rejected', 'Archived'].includes(str(team.fields.Status))
  )) {
    throw new Error('Select a valid club');
  }

  const clubName = team
    ? str(team.fields['Team Name'])
    : str(form.get('clubName'));

  const location = team
    ? [team.fields.City, team.fields.State]
        .filter(Boolean).join(', ')
    : str(form.get('clubLocation'));

  if (!clubName || clubName.length > 200 ||
      location.length > 200 || (!team && !location)) {
    throw new Error('Valid club details required');
  }

  const identity = team
    ? team.id
    : normalize(`${clubName}|${location}`);

  const hash = createHash('sha256')
    .update(JSON.stringify([project.id, identity, email]))
    .digest('hex');

  const key = `application:${hash}`;

  const { recruitmentId, declined } = await prisma.$transaction(async tx => {
    await tx.$executeRaw`
      INSERT INTO "FundraiseRegistrationLock" ("key","updatedAt")
      VALUES (${key},NOW())
      ON CONFLICT ("key") DO NOTHING
    `;

    await tx.$queryRaw`
      SELECT "key" FROM "FundraiseRegistrationLock"
      WHERE "key"=${key} FOR UPDATE
    `;

    const existing = await listAllRecords<Fields>('Recruitments', {
      filterByFormula: `{Key}='${escapeFormulaString(key)}'`,
    });

    if (existing.length > 1) {
      throw new Error('Duplicate application requires review');
    }

    const before = existing[0];
    const declined = !!before && str(before.fields['Recruitment Status']) === 'Rejected';
    if (before && !declined) return { recruitmentId: before.id, declined };

    const prospects = team && !invited
      ? (await listAllRecords<Fields>('Recruitments', {
          filterByFormula: `AND(LEFT({Key},12)!='application:',{Club Name}='${escapeFormulaString(clubName)}')`,
        })).filter(r =>
          links(r.fields.Project).includes(project.id) &&
          links(r.fields.Team).includes(team.id)
        )
      : [];
    const prospectId = invited?.recruitmentId ??
      (prospects.length === 1 ? prospects[0].id : '');

    const fields: Fields = {
      Key: key,
      Project: [project.id],
      'Club Name': clubName,
      'Club Location': location,
      'Applicant Name': applicant,
      'Applicant Email': email,
      'Recruitment Status': 'Pending review',
      'Fundraiser Idea': idea,
      'Fundraiser Type': method,
      'Goal Cents': goal,
      'Submitted Date': today(),
    };

    if (eventDate) fields['Event Date'] = eventDate;
    if (team) fields.Team = [team.id];
    if (prospectId) fields.Prospect = [prospectId];
    if (invited?.liaisonTerms.length) fields['Liaison Term'] = invited.liaisonTerms;

    if (before) {
      // We said no before. Put their new answers back in the list for another look.
      await updateRecord('Recruitments', before.id, { ...fields, 'Event Date': eventDate || null });
      return { recruitmentId: before.id, declined };
    }
    const recruitment = await createRecord('Recruitments', fields);
    return { recruitmentId: recruitment.id, declined };
  }, { timeout: 30000 });

  if (declined) return false;
  // A club that used its own sign-up link joins right away. A cold sign-up — picked from
  // the list or brand new, with no link — waits for a quick OK, so no one can join a club
  // they don't run, and no made-up club name goes public on its own.
  if (!clubCode) return false;
  try {
    const result = await approveSignUp(recruitmentId, team?.id ?? 'new');
    if (result.participationId) openPageSoon(result.participationId);
    if (result.welcome) sendWelcomeSoon(result.welcome);
    return result.status === 'Approved';
  } catch (error) {
    // The sign-up is saved. It shows up in Recruitment, waiting for an OK.
    console.error('Could not let a club in by itself', { recruitmentId }, error);
    return false;
  }
}
