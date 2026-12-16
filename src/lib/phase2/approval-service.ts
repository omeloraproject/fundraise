import "server-only";
import { prisma } from "@/lib/prisma";
import {
  createRecord, getRecord, listAllRecords, updateRecord
} from "@/lib/airtable";
import { requireFundraiseAdmin } from "./admin";
import { today } from "./project-data";
import {
  assertCaptainCapacity, participationKey, type CaptainTerm
} from "./domain";

/** A problem an admin can fix. The message is shown to them as is. */
export class ReviewError extends Error {}

type Fields = Record<string, unknown>;
type Row = { id: string; fields: Fields };

const str = (v: unknown) => typeof v === "string" ? v.trim() : "";
const links = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

function unique(rows: Row[], label: string) {
  if (rows.length > 1) throw new ReviewError(`Airtable has two copies of this ${label}. Delete one, then try again.`);
  return rows[0];
}

type Review = {
  applicationId: string;
  decision: "approve" | "reject";
  affiliationConfirmed: boolean;
  teamId?: string;
};

/** An admin approves or declines a sign-up. */
export async function reviewRecruitment(input: Review) {
  return review(input, await requireFundraiseAdmin());
}

/**
 * Let a club in right away. It works for a club's first captain; anyone after
 * that needs an invite from the captain. A new club with the same name as one we
 * already have throws a ReviewError, and the sign-up waits for an admin.
 */
export async function approveSignUp(applicationId: string, teamId: string) {
  return review(
    { applicationId, decision: "approve", affiliationConfirmed: true, teamId },
    "automatic sign-up",
    true
  );
}

async function review(input: Review, reviewer: string, firstCaptainOnly = false) {
  if (!/^rec[a-zA-Z0-9]{14}$/.test(input.applicationId)) {
    throw new Error("Invalid application");
  }
  if (!["approve", "reject"].includes(input.decision)) {
    throw new Error("Invalid decision");
  }

  const now = today();

  return prisma.$transaction(async tx => {
    // Serialize approval writes across teams and identities.
    const lock = "fundraise:recruitment-review:v1";
    await tx.$executeRaw`
      INSERT INTO "FundraiseRegistrationLock" ("key","updatedAt")
      VALUES (${lock},NOW()) ON CONFLICT ("key") DO NOTHING
    `;
    await tx.$queryRaw`
      SELECT "key" FROM "FundraiseRegistrationLock"
      WHERE "key"=${lock} FOR UPDATE
    `;

    const application = await getRecord<Fields>(
      "Recruitments", input.applicationId
    );

    if (!application ||
        !str(application.fields.Key).startsWith("application:") ||
        links(application.fields.Project).length !== 1) {
      throw new ReviewError("This sign-up isn't in Airtable anymore. Press Refresh.");
    }

    const fields = application.fields;
    const [projectId] = links(fields.Project);
    const status = str(fields["Recruitment Status"]);

    if (input.decision === "reject") {
      if (status === "Rejected") return { status: "Rejected" };
      if (status !== "Pending review") {
        throw new ReviewError("This sign-up was already approved. Press Refresh.");
      }

      // A partially completed approval must be reconciled before rejection.
      const terms = await listAllRecords<Fields>("Captains History");
      if (terms.some(t => str(t.fields.Evidence).includes("Application: " + application.id))) {
        throw new ReviewError("This sign-up is already partly approved. Approve it again to finish.");
      }

      await updateRecord("Recruitments", application.id, {
        "Recruitment Status": "Rejected"
      });
      return { status: "Rejected" };
    }

    if (status !== "Pending review" && status !== "Approved") {
      throw new ReviewError("This sign-up was already declined. Press Refresh.");
    }
    if (input.affiliationConfirmed !== true) {
      throw new Error("Confirm club affiliation before approval");
    }

    const existingTeamIds = links(fields.Team);
    if (existingTeamIds.length > 1) {
      throw new ReviewError("This sign-up is linked to two clubs in Airtable. Remove one, then try again.");
    }

    let teamId = existingTeamIds[0] || input.teamId || "";
    if (teamId === "new" && !existingTeamIds.length) {
      const clubName = str(fields["Club Name"]);
      const location = str(fields["Club Location"]);
      if (!clubName || !location || clubName.length > 200 || location.length > 200) throw new ReviewError("The club's name or location is missing. Add it in Airtable, then try again.");
      const marker = "Created from application: " + application.id;
      const teams = await listAllRecords<Fields>("Teams");
      const prior = unique(teams.filter(t => str(t.fields.Notes) === marker), "new club");
      const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
      if (!prior && teams.some(t => normalize(str(t.fields["Team Name"])) === normalize(clubName))) throw new ReviewError("We already have a club with this name. Pick it from the list instead.");
      const created = prior || await createRecord("Teams", {"Team Name":clubName, Status:"Approved", Notes:marker});
      teamId = created.id;
      await updateRecord("Recruitments", application.id, {Team:[teamId]});
    }
    if (existingTeamIds.length && input.teamId && input.teamId !== "new" && input.teamId !== teamId) {
      throw new ReviewError("This sign-up is already linked to a different club. Press Refresh.");
    }

    if (!/^rec[a-zA-Z0-9]{14}$/.test(teamId)) {
      throw new ReviewError("Pick a club first.");
    }

    const team = await getRecord<Fields>("Teams", teamId);
    if (!team || ["Rejected", "Archived"].includes(str(team.fields.Status))) {
      throw new ReviewError("This club is marked Rejected or Archived in Airtable.");
    }

    const email = str(fields["Applicant Email"]).toLowerCase();
    const name = str(fields["Applicant Name"]);
    if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw new ReviewError("The person's name or email is missing or isn't right. Fix it in Airtable, then try again.");
    }

    const [captains, histories, participations, project] = await Promise.all([
      listAllRecords<Fields>("Captains"),
      listAllRecords<Fields>("Captains History"),
      listAllRecords<Fields>("Teams History"),
      getRecord<Fields>("Projects", projectId),
    ]);

    let captain = unique(captains.filter(c =>
      str(c.fields.Email).toLowerCase() === email ||
      str(c.fields["Identity Key"]) === "email:" + email
    ), "captain");

    if (captain && str(captain.fields.Email).toLowerCase() !== email) {
      throw new ReviewError("This person is in Airtable with a different email. Fix their Captains record, then try again.");
    }

    const terms: CaptainTerm[] = histories.flatMap(h =>
      links(h.fields.Team).flatMap(t =>
        links(h.fields.Captain).map(c => ({
          captainId: c,
          teamId: t,
          email: "",
          start: str(h.fields["Start Date"]) || null,
          end: str(h.fields["End Date"]) || null,
          access: str(h.fields["Access Status"]).toLowerCase() === "approved"
            ? "approved" as const : "unverified" as const,
        }))
      )
    );

    if (firstCaptainOnly && terms.some(t =>
      t.teamId === teamId && t.access === "approved" && t.captainId !== captain?.id &&
      t.start !== null && t.start <= now && (!t.end || t.end > now)
    )) return { status: "Pending review" };

    assertCaptainCapacity(terms, teamId, captain?.id || "new", now);

    const key = participationKey(projectId, teamId);
    let participation = unique(participations.filter(p =>
      str(p.fields.Key) === key ||
      (links(p.fields.Project).includes(projectId) &&
       links(p.fields.Team).includes(teamId))
    ), "club's registration");

    if (participation &&
        (!links(participation.fields.Project).includes(projectId) ||
         !links(participation.fields.Team).includes(teamId))) {
      throw new Error("Participation identity mismatch");
    }

    const goal = Number(fields["Goal Cents"] || 0);
    const idea = str(fields["Fundraiser Idea"]);
    const method = str(fields["Fundraiser Type"]);
    const eventDate = str(fields["Event Date"]);

    if (!Number.isSafeInteger(goal) || goal < 0 || goal > 100000000 ||
        !idea || idea.length > 2000 ||
        !["donation","ticketed-event","product-sale","offline","hybrid"].includes(method)) {
      throw new ReviewError("The fundraiser idea, type or goal isn't right. Fix it in Airtable, then try again.");
    }

    if (!project) throw new Error("Project unavailable");

    if (eventDate && (
      !/^\d{4}-\d{2}-\d{2}$/.test(eventDate) ||
      Number.isNaN(Date.parse(eventDate)) ||
      new Date(eventDate).toISOString().slice(0, 10) !== eventDate ||
      (str(project.fields["Campaign Start"]) &&
       eventDate < str(project.fields["Campaign Start"])) ||
      (str(project.fields["Campaign End"]) &&
       eventDate > str(project.fields["Campaign End"]))
    )) throw new ReviewError("The event date is outside the project's dates. Fix it in Airtable, then try again.");

    if (!captain) {
      captain = await createRecord("Captains", {
        Name: name,
        Email: email,
        "Identity Key": "email:" + email
      });
    }

    if (!participation) {
      participation = await createRecord("Teams History", {
        Key: key,
        Team: [teamId],
        Project: [projectId],
        Stage: "Registered",
        "Registered Date": now,
        "Fundraiser Idea": idea,
        "Fundraiser Type": method,
        "Goal Cents": goal,
        ...(eventDate ? { "Event Date": eventDate } : {})
      });
    }

    const termKey = JSON.stringify([participation.id, captain.id]);
    let term = unique(histories.filter(h =>
      str(h.fields.Key) === termKey
    ), "captain's history");

    if (term && (
      !links(term.fields.Captain).includes(captain.id) ||
      !links(term.fields.Team).includes(teamId) ||
      !links(term.fields.Participation).includes(participation.id)
    )) throw new Error("Captain term identity mismatch");

    if (term && (
      str(term.fields["Start Date"]) > now ||
      str(term.fields["Access Status"]).toLowerCase() === "revoked" ||
      (str(term.fields["End Date"]) && str(term.fields["End Date"]) <= now)
    )) throw new ReviewError("This captain's access was ended before. Check Captains History in Airtable.");

    const evidence = "Application: " + application.id +
      "; affiliation confirmed by " + reviewer + "; " + now;

    if (!term) {
      term = await createRecord("Captains History", {
        Key: termKey,
        Captain: [captain.id],
        Team: [teamId],
        Participation: [participation.id],
        "Start Date": now,
        "Access Status": "unverified",
        Evidence: evidence
      });
    }

    const newlyIn = str(term.fields["Access Status"]).toLowerCase() !== "approved";

    // Record the approved affiliation before enabling portal access.
    await updateRecord("Recruitments", application.id, {
      Team: [teamId],
      "Recruitment Status": "Approved"
    });

    try {
      await updateRecord("Captains History", term.id, {
        "Access Status": "approved",
        "Start Date": str(term.fields["Start Date"]) || now,
        Evidence: [str(term.fields.Evidence), evidence].filter(Boolean).join("; ")
      });
    } catch (error) {
      // An ambiguous network failure requires reconciliation, not rollback.
      console.error("Captain access requires reconciliation", { applicationId: application.id, termId: term.id });
      throw error;
    }

    return {
      status: "Approved", teamId, participationId: participation.id,
      /** Who to email, the first time they get in. */
      welcome: newlyIn ? { to: email, club: str(team.fields["Team Name"]), project: str(project.fields["Project Name"]) } : null,
    };
  }, { timeout: 120000, maxWait: 10000 });
}
