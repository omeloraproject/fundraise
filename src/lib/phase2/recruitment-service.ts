import 'server-only';

import { createHash } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import {
  createRecord,
  getRecord,
  listAllRecords,
  escapeFormulaString,
} from '@/lib/airtable';

type Fields = Record<string, unknown>;

const str = (v: unknown) =>
  typeof v === 'string' ? v.trim() : '';

const links = (v: unknown): string[] =>
  Array.isArray(v)
    ? v.filter((x): x is string => typeof x === 'string')
    : [];

const normalize = (s: string) =>
  s.trim().toLowerCase().replace(/\s+/g, ' ');

export async function submitRecruitment(
  form: FormData,
  verifiedEmail: string,
  referral = ""
) {
  const email = normalize(verifiedEmail);
  const applicant = str(form.get('name'));
  const teamId = str(form.get('teamId'));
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

  const project = await getRecord<Fields>(
    'Projects',
    process.env.FUNDRAISE_PROJECT_ID || 'recK4yJnH8E1buTX6'
  );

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

  return prisma.$transaction(async tx => {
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

    if (existing.length === 1) {
      return { recruitmentId: existing[0].id };
    }

    const prospects = team
      ? await listAllRecords<Fields>('Recruitments', {
          filterByFormula:
            "LEFT({Key},7)='phase2:'",
        })
      : [];

    const matched = prospects.filter(r =>
      links(r.fields.Project).includes(project.id) &&
      links(r.fields.Team).includes(team?.id || '')
    );

    const referred = referral && /^[a-f0-9]{64}$/.test(referral) ? matched.filter(r=>str(r.fields['Referral Token'])===referral && links(r.fields['Liaison Term']).length===1) : [];
    const prospect = referred.length===1 ? referred[0] : matched.length === 1 ? matched[0] : null;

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
      'Submitted Date': new Date().toISOString().slice(0, 10),
    };

    if (eventDate) fields['Event Date'] = eventDate;
    if (team) fields.Team = [team.id];
    if (prospect) fields.Prospect = [prospect.id];
    if (referral && prospect && str(prospect.fields['Referral Token']) === referral && links(prospect.fields['Liaison Term']).length === 1) {
      fields['Liaison Term'] = links(prospect.fields['Liaison Term']);
    }


    const recruitment = await createRecord('Recruitments', fields);

    return { recruitmentId: recruitment.id };
  }, { timeout: 30000 });
}
