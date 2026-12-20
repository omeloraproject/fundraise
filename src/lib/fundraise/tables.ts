import "server-only";
import { cachedRecords } from "@/lib/airtable";
import { projectId } from "./project-data";

const RECRUITMENT_FIELDS = [
  "Key", "Project", "Team", "Club Name", "Club Location", "Liaison Term", "Distribution Date",
  "Recruitment Status", "Applicant Name", "Applicant Email", "Submitted Date",
  "Fundraiser Idea", "Fundraiser Type", "Goal Cents", "Event Date",
];

/**
 * Airtable hands out 100 records at a time, one page after another. Splitting by
 * the last letter of the record ID loads the pages side by side instead. The last
 * part takes every letter the others don't, so no record can be missed.
 */
const PARTS = ["0123456789ABCDE", "FGHIJKLMNOPQRSTU", "VWXYZabcdefghijk"];
async function recruitments() {
  const inPart = (letters: string) => `FIND(RIGHT(RECORD_ID(),1),'${letters}')`;
  const filters = [...PARTS.map(p => `${inPart(p)}>0`), `${inPart(PARTS.join(""))}=0`];
  const parts = await Promise.all(filters.map(part => cachedRecords("Recruitments", {
    filterByFormula: `AND({Project}!='',${part})`,
    fields: RECRUITMENT_FIELDS,
  })));
  return parts.flat();
}

/** The tables Fundraise reads, from the saved copies in lib/airtable. */
export const read = {
  projects: () => cachedRecords("Projects", { fields: [
    "Project Name", "Status", "Fundraising Goal", "Club Target", "Campaign Start", "Campaign End", "Registration Open",
    "Slug", "Summary", "Project Summary", "Booking URL", "Group Chat URL", "Resources URL",
  ] }),
  /** The project clubs are fundraising for now. */
  currentProject: async () => (await read.projects()).find(p => p.id === projectId()),
  recruitments,
  participations: () => cachedRecords("Teams History", { fields: [
    "Team", "Project", "Registered Date", "Meeting Scheduled", "Meeting Completed", "Funds Submitted",
    "Fundraiser Idea", "Fundraiser Type", "Event Date", "Goal Cents", "Reported Cents",
    "Help Request", "Help Asked", "Help Handled", "Cancel Reason", "Cancel Asked", "Cancelled",
  ] }),
  fundraisers: () => cachedRecords("Team Fundraisers", { fields: [
    "Name", "Linked Team", "Linked Project", "Teams History", "Fundraising Goal", "Fundraiser Idea", "Fundraiser Type",
    "Preferred Date", "Fundraiser Date", "Slug", "Givebutter Code", "Givebutter Campaign ID",
    "Money Collected", "Money Spent", "People Who Came", "What They'd Change", "Results Sent", "Payment Reported",
  ] }),
  donations: () => cachedRecords("Donations", { fields: [
    "Value", "Status", "Donor Name", "Donation Date", "Refunded At", "Linked Project", "Linked Team Project",
    "Givebutter Transaction ID",
  ] }),
  liaisons: () => cachedRecords("Liaisons", { fields: ["Name", "Email"] }),
  liaisonTerms: () => cachedRecords("Liaisons History", { fields: ["Liaison", "Division"] }),
  captains: () => cachedRecords("Captains", { fields: ["Name", "Email"] }),
  chats: () => cachedRecords("Group Chats", { fields: ["Name", "Region", "School Year", "Link", "Notes"] }),
  captainTerms: () => cachedRecords("Captains History", { fields: ["Captain", "Team", "Access Status"] }),
};

/** The same tables by name, for the Refresh button. */
export const ADMIN_TABLES = [
  "Projects", "Recruitments", "Teams History", "Team Fundraisers", "Donations",
  "Liaisons", "Liaisons History", "Captains", "Captains History", "Advisors", "Advisors History", "Teams", "Group Chats",
];
