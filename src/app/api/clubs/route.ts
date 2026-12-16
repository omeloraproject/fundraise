import { NextResponse } from "next/server";
import { getClubOptions } from "@/lib/phase2/admin-data";
import { clubFromLink } from "@/lib/phase2/club-invite";
import { projectId } from "@/lib/phase2/project-data";
import { clubsAlreadyIn } from "@/lib/phase2/signup-data";

export const dynamic = "force-dynamic";

const plain = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Club names for the sign-up form on omelora.org.
 *   ?q=school name   up to 8 matches
 *   ?code=…          the club behind a sign-up link
 * `taken` means it already signed up and has a captain.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  try {
    const code = params.get("code");
    if (code) {
      const [club, taken] = await Promise.all([clubFromLink(code), clubsAlreadyIn()]);
      if (!club || club.projectId !== projectId()) return NextResponse.json({ error: "Unknown club" }, { status: 404 });
      return NextResponse.json({ club: { id: club.teamId, name: club.name, taken: taken.has(club.teamId) } });
    }
    const words = plain((params.get("q") ?? "").slice(0, 80)).split(" ").filter(Boolean);
    if (words.join("").length < 2) return NextResponse.json({ clubs: [] });
    const [clubs, taken] = await Promise.all([getClubOptions(), clubsAlreadyIn()]);
    // Every word has to start a word in the name. Clubs that have the exact words come first.
    const found = clubs
      .map(club => ({ club, name: ` ${plain(`${club.name} ${club.location}`)} ` }))
      .filter(({ name }) => words.every(w => name.includes(" " + w)))
      .map(({ club, name }) => ({ club, exact: words.filter(w => name.includes(` ${w} `)).length }))
      .sort((a, b) => b.exact - a.exact)
      .slice(0, 8).map(({ club }) => club);
    return NextResponse.json({ clubs: found.map(c => ({ id: c.id, name: c.name, location: c.location, taken: taken.has(c.id) })) });
  } catch (error) {
    console.error("Couldn't look up clubs", error);
    return NextResponse.json({ error: "Couldn't look up clubs" }, { status: 502 });
  }
}
