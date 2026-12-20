import "server-only";
import { auth } from "@/auth";
import { escapeFormulaString, listAllRecords } from "@/lib/airtable";
import { links, projectId, str } from "./project-data";

export async function ownApplications() {
  const email = (await auth())?.user?.email?.trim().toLowerCase();
  if (!email) return [];

  const rows = await listAllRecords<Record<string, unknown>>(
    "Recruitments",
    {
      filterByFormula:
        `AND(LEFT({Key},12)='application:',LOWER({Applicant Email})='${escapeFormulaString(email)}')`,
    }
  );

  return rows.filter(row =>
    links(row.fields.Project).includes(projectId()) &&
    str(row.fields["Recruitment Status"]) === "Pending review"
  );
}
