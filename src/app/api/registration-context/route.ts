import { NextResponse } from "next/server";
import { getClubOptions } from "@/lib/fundraise/admin-data";
import { clubFromLink } from "@/lib/fundraise/club-invite";
import { isClubCode } from "@/lib/fundraise/club-links";
import { clubsAlreadyIn, signUpProjectBySlug } from "@/lib/fundraise/signup-data";
import { eventDates } from "@/app/portal/change/dates";
import { projectId, today } from "@/lib/fundraise/project-data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const slug = params.get("slug") ?? "";
  const code = params.get("code") ?? "";

  try {
    const project = await signUpProjectBySlug(slug);

    if (!project || !project.open || project.id !== projectId()) {
      return NextResponse.json(
        { error: "Registration is not open for this project." },
        { status: 404 }
      );
    }

    if (code && !isClubCode(code)) {
      return NextResponse.json(
        { error: "Invalid invitation link." },
        { status: 400 }
      );
    }

    const [invited, clubs, taken] = await Promise.all([
      code ? clubFromLink(code) : null,
      code ? [] : getClubOptions(),
      clubsAlreadyIn(project.id),
    ]);

    if (code && invited?.projectId !== project.id) {
      return NextResponse.json(
        { error: "This invitation is not valid for this project." },
        { status: 404 }
      );
    }

    if (invited && taken.has(invited.teamId)) {
      return NextResponse.json(
        { error: "Your club is already registered." },
        { status: 409 }
      );
    }

    return NextResponse.json({
      project: { id: project.id },
      clubs: clubs.map(c => ({
        id: c.id,
        name: c.name,
        location: c.location ?? "",
        taken: taken.has(c.id),
      })),
      club: invited?.name ?? "",
      code,
      email: "",
      share: project.share,
      dates: eventDates(project.start, project.end, today()),
      datesText: project.dates,
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Couldn't load registration. Please try again." },
      { status: 502 }
    );
  }
}
