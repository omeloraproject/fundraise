import "server-only";
import { listAllRecords } from "@/lib/airtable";

export { longDate } from "@/lib/format";

export const projectId = () =>
  process.env.FUNDRAISE_PROJECT_ID || "recK4yJnH8E1buTX6";

export const str = (v: unknown) => typeof v === "string" ? v : "";
export const links = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

/** The address if it's a real https link, otherwise nothing. */
export function httpsUrl(v: unknown) {
  try {
    const url = new URL(str(v));
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

/** "$20,000", or "$12.50" when there are cents. */
export const money = (v: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD",
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2
  }).format(v);

/** Today's date in New York, as Airtable stores dates. */
export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());

export async function projectRecords(table: string, field = "Project") {
  const rows = await listAllRecords<Record<string, unknown>>(table);
  return rows.filter(r => links(r.fields[field]).includes(projectId()));
}
