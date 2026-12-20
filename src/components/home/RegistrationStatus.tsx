import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { accessibleTeams } from "@/lib/fundraise/access";
import { escapeFormulaString, listAllRecords } from "@/lib/airtable";
import { links, projectId, str } from "@/lib/fundraise/project-data";
import Link from "next/link";
import { AuthCard, buttonClasses } from "@omelora/sunrise";

const STATUS: Record<string, string> = {
  "Pending review": "We're checking one thing. We'll email you when you're in.",
  Approved: "This club is in, but you don't have access. Ask your captain for an invite.",
  Rejected: "We couldn't let this club in. Email us if you think that's a mistake.",
};

export default async function RegistrationStatus() {
  const session = await auth();
  const email = session?.user?.email?.trim().toLowerCase();
  if (!email) redirect("/signin");

  const admins = (process.env.FUNDRAISE_ADMIN_EMAILS || "")
    .split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  if (admins.includes(email)) redirect("/dashboard");

  if ((await accessibleTeams(email)).length) redirect("/dashboard");

  const applications = (await listAllRecords<Record<string, unknown>>("Recruitments", {
    filterByFormula: `AND(LEFT({Key},12)='application:',LOWER({Applicant Email})='${escapeFormulaString(email)}')`,
  })).filter(r => links(r.fields.Project).includes(projectId()));

  return (
    <AuthCard appName="Fundraise" title={applications.length ? "Your sign-up" : "You're not in a club yet"}>
      {applications.map(a => (
        <div key={a.id} className="rounded-xl border border-border p-4">
          <p className="text-sm font-medium text-foreground">{str(a.fields["Club Name"])}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{STATUS[str(a.fields["Recruitment Status"])] ?? STATUS["Pending review"]}</p>
        </div>
      ))}
      {applications.length ? null : <p className="text-center text-sm leading-relaxed text-muted-foreground">Did your club already sign up? Ask your captain to invite you. If not, sign it up here.</p>}
      <Link className={buttonClasses({ variant: applications.length ? "ghost" : "primary", size: applications.length ? "sm" : "lg", className: "w-full" })} href="/register">
        {applications.length ? "Sign up another club" : "Sign up your club"}
      </Link>
    </AuthCard>
  );
}
