import { NextResponse } from "next/server";
import { getClubOptions } from "@/lib/fundraise/admin-data";
import { clubFromLink } from "@/lib/fundraise/club-invite";
import { searchClubs } from "@/lib/fundraise/club-search";
import { projectId } from "@/lib/fundraise/project-data";
import { clubsAlreadyIn } from "@/lib/fundraise/signup-data";

export const dynamic = "force-dynamic";

/**
 * Club names for the sign-up form on omelora.org.
 *   ?q=school name   up to 8 matches, typos allowed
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
    const query = (params.get("q") ?? "").slice(0, 80);
    if (query.trim().length < 2) return NextResponse.json({ clubs: [] });
    const [clubs, taken] = await Promise.all([getClubOptions(), clubsAlreadyIn()]);
    const found = searchClubs(clubs, query);
    return NextResponse.json({ clubs: found.map(c => ({ id: c.id, name: c.name, location: c.location, taken: taken.has(c.id) })) });
  } catch (error) {
    console.error("Couldn't look up clubs", error);
    return NextResponse.json({ error: "Couldn't look up clubs" }, { status: 502 });
  }
}
