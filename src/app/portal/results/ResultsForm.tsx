"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, X } from "lucide-react";
import { Button, Input, Notice, Textarea, textLink } from "@omelora/sunrise";
import { formatUsd, parseDollars } from "@/lib/format";
import type { Results } from "@/lib/fundraise/fundraiser-rows";
import type { Answer, ResultsInput } from "@/lib/fundraise/save-results";
import { MAX_PHOTOS } from "./limits";

type Photo = { key: string; blob: Blob; preview: string };

/** Make a photo small enough to send. This also drops hidden details like where it was taken. */
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("No image")), "image/jpeg", 0.8));
}

export function ResultsForm({ id, saved, photosSent, locked, save, addPhoto, byLink = false, paymentUrl = "" }: {
  /** The club's Teams History ID, or the code from its link. */
  id: string;
  saved: Results | null;
  photosSent: number;
  /** True once we have their money, or for someone who can only look. */
  locked: boolean;
  save: (input: ResultsInput) => Promise<Answer>;
  addPhoto: (form: FormData) => Promise<Answer>;
  /** Legacy clubs go to their own no-login thank-you page. */
  byLink?: boolean;
  paymentUrl?: string;
}) {
  const router = useRouter();
  const [collected, setCollected] = useState(saved ? String(saved.collected) : "");
  const [spent, setSpent] = useState(saved ? String(saved.spent) : "");
  const [paymentReported, setPaymentReported] = useState(saved?.paymentReported ?? false);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const room = MAX_PHOTOS - photosSent - photos.length;
  const net = Math.round(((parseDollars(collected || "0") ?? NaN) - (parseDollars(spent || "0") ?? NaN)) * 100) / 100;

  // Free the previews when leaving the page.
  useEffect(() => () => photos.forEach(p => URL.revokeObjectURL(p.preview)), []); // eslint-disable-line react-hooks/exhaustive-deps

  async function pick(files: FileList | null) {
    setError("");
    const picked = [...(files ?? [])];
    if (picked.length > room) setError(`You can send up to ${MAX_PHOTOS} photos, so we kept the first ${room}.`);
    for (const file of picked.slice(0, room)) {
      try {
        const blob = await shrink(file);
        setPhotos(now => [...now, { key: crypto.randomUUID(), blob, preview: URL.createObjectURL(blob) }]);
      } catch {
        setError(`We couldn't open ${file.name}. Try a JPG or PNG.`);
      }
    }
  }

  function remove(photo: Photo) {
    URL.revokeObjectURL(photo.preview);
    setPhotos(now => now.filter(p => p.key !== photo.key));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    setError("");
    setBusy("Saving…");
    try {
      const result = await save({ id, collected: text("collected"), spent: text("spent"), people: text("people"), change: text("change"), ...(paymentUrl ? { paymentReported } : {}) });
      if (!result.ok) return setError(result.message);

      // One at a time. A photo leaves the list once it's sent, so trying again never sends it twice.
      let failed = 0;
      for (const [i, photo] of photos.entries()) {
        setBusy(`Sending photo ${i + 1} of ${photos.length}…`);
        const body = new FormData();
        body.set("id", id);
        body.set("photo", new File([photo.blob], "photo.jpg", { type: "image/jpeg" }));
        const sent = await addPhoto(body).catch(() => ({ ok: false }));
        if (sent.ok) remove(photo); else failed++;
      }
      if (failed) return setError(`Your answers are saved, but ${failed} ${failed === 1 ? "photo" : "photos"} didn't go through. Press Save to try again.`);
      if (!byLink) return router.push("/dashboard");
      router.replace(`/results/${encodeURIComponent(id)}/thanks`);
    } catch {
      setError("Couldn't save that. Check your connection and try again.");
    } finally {
      setBusy("");
    }
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={locked || !!busy} className="flex flex-col gap-5">
        {locked ? <Notice>These are your final answers. Email us if something&apos;s off.</Notice> : null}
        <Input label="How much money did you collect?" hint={byLink ? "Cash, tickets and sales. Don't count gifts people gave online." : "Cash, tickets and sales. Don't count gifts people gave on your page."}
          name="collected" inputMode="decimal" placeholder="250" required value={collected} onChange={e => setCollected(e.target.value)} />
        <Input label="How much did you spend?" hint="Supplies, food or a deposit. Put 0 if nothing."
          name="spent" inputMode="decimal" placeholder="40" required value={spent} onChange={e => setSpent(e.target.value)} />
        {Number.isFinite(net) && collected ? (
          <p className="rounded-lg bg-primary-soft px-4 py-3 text-sm text-foreground">
            {net > 0 ? <>That leaves <strong>{formatUsd(net)}</strong> to send in.</> : "That leaves nothing to send in, and that's okay."}
          </p>
        ) : null}
        <Input label="How many people came?" hint="Your best guess is fine." name="people" inputMode="numeric" placeholder="35" required defaultValue={saved ? String(saved.people) : ""} />
        <Textarea label="What would you do differently? (optional)" name="change" rows={3} maxLength={2000} defaultValue={saved?.change ?? ""} />

        <div>
          <p className="text-sm font-medium text-foreground">Photos (optional)</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {photosSent ? `You've sent ${photosSent}. ` : ""}Only our team sees these. Please ask the people in them first.
          </p>
          {photos.length ? (
            <ul className="mt-3 grid grid-cols-3 gap-3">
              {photos.map((p, i) => (
                <li key={p.key} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.preview} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-lg border border-border object-cover" />
                  <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => remove(p)}
                    className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"><X className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          ) : null}
          {room > 0 && !locked ? (
            <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-input px-4 py-4 text-sm font-medium text-foreground focus-within:ring-2 focus-within:ring-ring hover:bg-muted">
              <ImagePlus className="h-5 w-5" aria-hidden /> Add photos
              <input type="file" accept="image/*" multiple className="sr-only" onChange={e => { void pick(e.target.files); e.target.value = ""; }} />
            </label>
          ) : null}
        </div>

        {paymentUrl && !locked ? (
          <div className="space-y-3 rounded-lg border border-border p-4">
            <p className="text-sm font-medium text-foreground">
              Send your fundraiser proceeds
            </p>
            {!paymentReported ? (
              <p className="text-sm leading-relaxed text-muted-foreground">
                <a
                  href={paymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={textLink}
                >
                  Donate through Givebutter
                </a>.
                If possible, include your club name in the donation note, then return here.
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Thank you! We&apos;ll verify your payment separately.
              </p>
            )}
            <label className="flex items-start gap-3 text-sm text-foreground">
              <input
                type="checkbox"
                checked={paymentReported}
                onChange={e => setPaymentReported(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-primary"
              />
              We have sent our fundraiser proceeds.
            </label>
          </div>
        ) : null}

        {error ? <p role="alert" ref={el => el?.scrollIntoView({ block: "center" })} className="text-sm text-destructive">{error}</p> : null}
        {locked ? null : <Button type="submit" size="lg">{busy || "Save"}</Button>}
      </fieldset>
    </form>
  );
}
