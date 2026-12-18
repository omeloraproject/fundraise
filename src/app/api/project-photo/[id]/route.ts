import { getRecord } from "@/lib/airtable";

/** A project's photo. Airtable's own links stop working after a couple of hours. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const project = await getRecord<{ Thumbnail?: { url: string; type?: string; thumbnails?: { large?: { url: string } } }[] }>("Projects", (await params).id);
  const photo = project?.fields.Thumbnail?.[0];
  const url = photo && photo.type?.startsWith("image/") ? photo.thumbnails?.large?.url ?? photo.url : null;
  const image = url ? await fetch(url, { cache: "no-store" }) : null;
  if (!image?.ok) return new Response(null, { status: 404 });
  return new Response(image.body, {
    headers: {
      "Content-Type": photo?.type ?? "image/jpeg",
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
