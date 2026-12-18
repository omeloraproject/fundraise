import { getRecord } from "@/lib/airtable";

type Photo = { id: string; url: string; filename: string; thumbnails?: { large?: { url: string } } };

/** Event photos, read fresh because Airtable's photo links stop working after a couple of hours. */
export async function EventPhotos({ fundraiserId }: { fundraiserId: string }) {
  const photos = (await getRecord<{ Photos?: Photo[] }>("Team Fundraisers", fundraiserId).catch(() => null))?.fields.Photos ?? [];
  if (!photos.length) return <p className="text-sm text-foreground">None sent</p>;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {photos.map((p, i) => (
        <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className="overflow-hidden rounded-lg border border-border hover:opacity-80">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.thumbnails?.large?.url ?? p.url} alt={`Event photo ${i + 1}`} className="aspect-square w-full object-cover" />
        </a>
      ))}
    </div>
  );
}
