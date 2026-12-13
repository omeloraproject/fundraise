import "server-only";
import { listAllRecords } from "@/lib/airtable";

export const projectId = () =>
  process.env.FUNDRAISE_PROJECT_ID || "recK4yJnH8E1buTX6";

export const str = (v: unknown) => typeof v === "string" ? v : "";
export const links = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

export const money = (v: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD"
  }).format(v);

export async function projectRecords(table: string, field = "Project") {
  const rows = await listAllRecords<Record<string, unknown>>(table);
  return rows.filter(r => links(r.fields[field]).includes(projectId()));
}
