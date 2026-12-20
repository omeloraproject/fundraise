import "server-only";

import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { listAllRecords, escapeFormulaString } from "@/lib/airtable";
import { signUpProject } from "./signup-data";

export async function confirmationProject(
  id?: string,
  requireApproved = false
) {
  const email = (await auth())?.user?.email?.trim().toLowerCase();

  if (!email) redirect("/signin");

  if (!id || !/^rec[A-Za-z0-9]{14}$/.test(id)) {
    redirect("/dashboard");
  }

  const project = await signUpProject(id);

  if (project.id !== id) redirect("/dashboard");

  const registrations = await listAllRecords<Record<string, unknown>>(
    "Recruitments",
    {
      filterByFormula:
        `LOWER({Applicant Email})='${escapeFormulaString(email)}'`,
      fields: [
        "Applicant Email",
        "Project",
        "Recruitment Status"
      ],
    }
  );

  const allowed = registrations.some(record => {
    const projects = record.fields.Project;
    const status = String(
      record.fields["Recruitment Status"] ?? ""
    ).trim().toLowerCase();

    return (
      Array.isArray(projects) &&
      projects.includes(id) &&
      (
        status === "approved" ||
        (!requireApproved && status === "pending review")
      )
    );
  });

  if (!allowed) redirect("/dashboard");

  return project;
}
