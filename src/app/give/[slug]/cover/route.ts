import { prisma } from "@/lib/prisma";

/** A live fundraiser's cover photo. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (process.env.CLUBS_ENABLED !== "1") return new Response(null, { status: 404 });
  const f = await prisma.clubFundraiser.findUnique({ where: { slug: (await params).slug }, select: { status: true, cover: true } });
  if (!f?.cover || !["published", "ended", "cancelled"].includes(f.status)) return new Response(null, { status: 404 });
  // The page adds ?v= with the time it was saved, so a new photo gets a new address.
  return new Response(new Uint8Array(f.cover.data), { headers: { "Content-Type": f.cover.type, "Cache-Control": "public, max-age=3600, s-maxage=86400", "X-Content-Type-Options": "nosniff" } });
}
