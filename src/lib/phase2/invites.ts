import "server-only";
import { createHash, createHmac } from "node:crypto";
import { listAllRecords, recentRecords } from "@/lib/airtable";
import { captainsOf } from "./access";
import { teamNames } from "./admin-data";
import { links, str } from "./project-data";
import { read } from "./tables";

type Fields = Record<string, unknown>;
export const digest = (s: string) => createHash("sha256").update(s).digest("hex");

/** The secret part of an invite link. It's worked out from our own key, so Airtable never holds it. */
export function inviteToken(nonce: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is missing");
  return createHmac("sha256", secret).update("captain-invite:" + nonce).digest("hex");
}

/** What we saved with an invite. Older ones have no nonce, so their link can't be shown again. */
export function inviteDetails(evidence: unknown): { expires: number; nonce: string; issuer: string } {
  try {
    const saved = JSON.parse(str(evidence));
    return { expires: Number(saved.expires) || 0, nonce: str(saved.nonce), issuer: str(saved.issuer) };
  } catch {
    return { expires: 0, nonce: "", issuer: "" };
  }
}

/** People a club invited who haven't joined yet. */
export async function pendingInvites(teamId: string) {
  const [terms, people, captains] = await Promise.all([
    recentRecords("Captains History", { filterByFormula: "LEFT({Key},7)='invite:'", fields: ["Captain", "Team", "Access Status", "Evidence"] }),
    read.captains(), captainsOf(teamId),
  ]);
  const joined = new Set(captains.map(c => c.id));
  const waiting = new Map<string, { id: string; name: string; path: string }>();
  for (const { id, fields } of terms) {
    const person = links(fields.Captain)[0];
    const { expires, nonce } = inviteDetails(fields.Evidence);
    if (!person || joined.has(person) || !links(fields.Team).includes(teamId) ||
      str(fields["Access Status"]).toLowerCase() !== "unverified" || expires < Date.now()) continue;
    const found = people.find(p => p.id === person);
    waiting.set(person, {
      id, name: str(found?.fields.Name) || str(found?.fields.Email) || "Someone",
      path: nonce ? "/accept-captain?token=" + inviteToken(nonce) : waiting.get(person)?.path ?? "",
    });
  }
  return [...waiting.values()];
}

/** What an invite link is for, read fresh, or null if it isn't real. */
export async function findInvite(token: string) {
  const [term] = await listAllRecords<Fields>("Captains History", { filterByFormula: `{Key}='invite:${digest(token)}'` });
  if (!term) return null;
  const [teamId, personId] = [links(term.fields.Team)[0] ?? "", links(term.fields.Captain)[0] ?? ""];
  const [names, people] = await Promise.all([teamNames([teamId]), listAllRecords<Fields>("Captains", { fields: ["Email", "Name"] })]);
  const { expires, issuer } = inviteDetails(term.fields.Evidence);
  return {
    club: names.get(teamId) || "your club",
    email: str(people.find(p => p.id === personId)?.fields.Email).trim().toLowerCase(),
    from: str(people.find(p => str(p.fields.Email).trim().toLowerCase() === issuer.trim().toLowerCase())?.fields.Name),
    joined: str(term.fields["Access Status"]).toLowerCase() === "approved",
    expired: expires < Date.now(),
  };
}
