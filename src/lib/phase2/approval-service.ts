import "server-only";
import { prisma } from "@/lib/prisma";
import {
  createRecord, getRecord, listAllRecords, updateRecord
} from "@/lib/airtable";
import { requireFundraiseAdmin } from "./admin";
import {
  assertCaptainCapacity, participationKey, type CaptainTerm
} from "./domain";

type Fields = Record<string, unknown>;
type Row = { id: string; fields: Fields };

const str = (v: unknown) => typeof v === "string" ? v.trim() : "";
const links = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

function unique(rows: Row[], label: string) {
  if (rows.length > 1) throw new Error("Duplicate " + label + " requires reconciliation");
  return rows[0];
}

export async function reviewRecruitment(input: {
  applicationId: string;
  decision: "approve" | "reject";
  affiliationConfirmed: boolean;
  teamId?: string;
}) {
  const reviewer = await requireFundraiseAdmin();

  if (!/^rec[a-zA-Z0-9]{14}$/.test(input.applicationId)) {
    throw new Error("Invalid application");
  }
  if (!["approve", "reject"].includes(input.decision)) {
    throw new Error("Invalid decision");
  }

  const projectId = process.env.FUNDRAISE_PROJECT_ID || "recK4yJnH8E1buTX6";
  const now = new Date().toISOString().slice(0, 10);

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
        !links(application.fields.Project).includes(projectId)) {
      throw new Error("Application not found");
    }

    const fields = application.fields;
    const status = str(fields["Recruitment Status"]);

    if (input.decision === "reject") {
      if (status === "Rejected") return { status: "Rejected" };
      if (status !== "Pending review") {
        throw new Error("Only pending applications may be rejected");
      }

      // A partially completed approval must be reconciled before rejection.
      const terms = await listAllRecords<Fields>("Captains History");
      if (terms.some(t => str(t.fields.Evidence).includes("Application: " + application.id))) {
        throw new Error("Approval already started; reconcile before rejection");
      }

      await updateRecord("Recruitments", application.id, {
        "Recruitment Status": "Rejected"
      });
      return { status: "Rejected" };
    }

    if (status !== "Pending review" && status !== "Approved") {
      throw new Error("Application is not pending");
    }
    if (input.affiliationConfirmed !== true) {
      throw new Error("Confirm club affiliation before approval");
    }

    const existingTeamIds = links(fields.Team);
    if (existingTeamIds.length > 1) {
      throw new Error("Ambiguous team association");
    }

    let teamId = existingTeamIds[0] || input.teamId || "";
    if (teamId === "new" && !existingTeamIds.length) {
      const clubName = str(fields["Club Name"]);
      const location = str(fields["Club Location"]);
      if (!clubName || !location || clubName.length > 200 || location.length > 200) throw new Error("Invalid club details");
      const marker = "Created from application: " + application.id;
      const teams = await listAllRecords<Fields>("Teams");
      const prior = unique(teams.filter(t => str(t.fields.Notes) === marker), "new club reservation");
      const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
      if (!prior && teams.some(t => normalize(str(t.fields["Team Name"])) === normalize(clubName))) throw new Error("Possible existing club; select it or reconcile manually");
      const created = prior || await createRecord("Teams", {"Team Name":clubName, Status:"Approved", Notes:marker});
      teamId = created.id;
      await updateRecord("Recruitments", application.id, {Team:[teamId]});
    }
    if (existingTeamIds.length && input.teamId && input.teamId !== "new" && input.teamId !== teamId) {
      throw new Error("Application is already linked to another team");
    }

    if (!/^rec[a-zA-Z0-9]{14}$/.test(teamId)) {
      throw new Error("Match the application to a verified club first");
    }

    const team = await getRecord<Fields>("Teams", teamId);
    if (!team || ["Rejected", "Archived"].includes(str(team.fields.Status))) {
      throw new Error("Team unavailable");
    }

    const email = str(fields["Applicant Email"]).toLowerCase();
    const name = str(fields["Applicant Name"]);
    if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw new Error("Invalid applicant identity");
    }

    const [captains, histories, participations] = await Promise.all([
      listAllRecords<Fields>("Captains"),
      listAllRecords<Fields>("Captains History"),
      listAllRecords<Fields>("Teams History"),
    ]);

    let captain = unique(captains.filter(c =>
      str(c.fields.Email).toLowerCase() === email ||
      str(c.fields["Identity Key"]) === "email:" + email
    ), "captain identity");

    if (captain && str(captain.fields.Email).toLowerCase() !== email) {
      throw new Error("Captain identity mismatch");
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

    assertCaptainCapacity(terms, teamId, captain?.id || "new", now);

    const key = participationKey(projectId, teamId);
    let participation = unique(participations.filter(p =>
      str(p.fields.Key) === key ||
      (links(p.fields.Project).includes(projectId) &&
       links(p.fields.Team).includes(teamId))
    ), "team participation");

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
      throw new Error("Invalid fundraiser proposal");
    }

    const project = await getRecord<Fields>("Projects", projectId);
    if (!project) throw new Error("Project unavailable");

    if (eventDate && (
      !/^\d{4}-\d{2}-\d{2}$/.test(eventDate) ||
      Number.isNaN(Date.parse(eventDate)) ||
      new Date(eventDate).toISOString().slice(0, 10) !== eventDate ||
      (str(project.fields["Campaign Start"]) &&
       eventDate < str(project.fields["Campaign Start"])) ||
      (str(project.fields["Campaign End"]) &&
       eventDate > str(project.fields["Campaign End"]))
    )) throw new Error("Invalid event date");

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
    ), "captain term");

    if (term && (
      !links(term.fields.Captain).includes(captain.id) ||
      !links(term.fields.Team).includes(teamId) ||
      !links(term.fields.Participation).includes(participation.id)
    )) throw new Error("Captain term identity mismatch");

    if (term && (
      str(term.fields["Start Date"]) > now ||
      str(term.fields["Access Status"]).toLowerCase() === "revoked" ||
      (str(term.fields["End Date"]) && str(term.fields["End Date"]) <= now)
    )) throw new Error("Expired or revoked term requires manual review");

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

    return { status: "Approved", teamId, participationId: participation.id };
  }, { timeout: 120000, maxWait: 10000 });
}
