"use client";
import { useEffect, useRef, useState } from "react";
import { Button, Input, Textarea } from "@omelora/sunrise";
import { slugifySegment } from "@/lib/format";
import { encode } from "@/lib/vendor/uqr.mjs";

// A letter-size page at 200 dots per inch.
const [WIDTH, HEIGHT, EDGE] = [1700, 2200, 130];
type Poster = { club: string; project: string; url: string; title: string; when: string; where: string; details: string };

/** Split text into lines that fit, shrinking it until there are few enough. */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, family: string, width: number, most: number) {
  for (let px = size; ; px -= 4) {
    ctx.font = `${weight} ${px}px ${family}`;
    const lines: string[] = [];
    for (const paragraph of text.trim().split("\n")) {
      let line = "";
      for (const word of paragraph.split(/\s+/)) {
        const next = line ? line + " " + word : word;
        if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
      }
      lines.push(line);
    }
    const fits = lines.length <= most && lines.every(line => ctx.measureText(line).width <= width);
    if (fits || px <= 28) return { lines: lines.slice(0, most), px };
  }
}

function draw(canvas: HTMLCanvasElement, p: Poster) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const family = getComputedStyle(document.body).fontFamily;
  const inside = WIDTH - EDGE * 2;
  const [orange, ink, soft] = ["#FF971E", "#1F1F1F", "#5C5C5C"];
  const write = (text: string, weight: number, size: number, y: number, color: string, most: number, width = inside) => {
    const { lines, px } = fit(ctx, text, weight, size, family, width, most);
    ctx.fillStyle = color;
    lines.forEach((line, i) => ctx.fillText(line, EDGE, y + px + i * px * 1.18));
    return y + px * 0.25 + lines.length * px * 1.18;
  };

  ctx.fillStyle = "#FFF9F1";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = orange;
  ctx.fillRect(0, 0, WIDTH, 250);
  ctx.textAlign = "left";
  write(p.club, 700, 64, 88, "#FFFFFF", 1);

  let y = write(p.title || "Come support our fundraiser", 800, 190, 350, ink, 3) + 70;
  for (const [label, value] of [["When", p.when], ["Where", p.where]]) {
    if (!value.trim()) continue;
    ctx.font = `700 40px ${family}`;
    ctx.fillStyle = "#B85F00";
    ctx.fillText(label.toUpperCase(), EDGE, y + 40);
    y = write(value, 700, 76, y + 50, ink, 2) + 40;
  }
  if (p.details.trim()) write(p.details, 400, 54, y + 20, soft, Math.max(1, Math.min(6, Math.floor((1560 - y) / 64))));

  // The bottom: what it's for, and a code to give from a phone.
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 1640, WIDTH, HEIGHT - 1640);
  ctx.fillStyle = orange;
  ctx.fillRect(0, 1640, WIDTH, 12);
  const code = p.url ? 400 : 0;
  const beside = inside - (code ? code + 70 : 0);
  let low = write("Raising money for", 400, 44, 1730, soft, 1, beside);
  low = write(p.project, 700, 72, low + 8, ink, 3, beside);
  if (!p.url) return;
  write("Can't make it? Scan to give.", 600, 46, low + 24, "#B85F00", 2, beside);
  const qr = encode(p.url, { ecc: "M", border: 0 });
  const [left, top, dot] = [WIDTH - EDGE - code, 1720, code / qr.size];
  ctx.fillStyle = "#000000";
  qr.data.forEach((row, r) => row.forEach((dark, c) => {
    if (!dark) return;
    const [x0, y0, x1, y1] = [c, r, c + 1, r + 1].map(n => Math.round(n * dot));
    ctx.fillRect(left + x0, top + y0, x1 - x0, y1 - y0);
  }));
}

export function PrintPoster({ team, idea, date, project, donationUrl }: {
  team: string;
  idea: string;
  /** Already written out, like "February 5, 2027". */
  date: string;
  project: string;
  /** The club's page, or empty if it isn't ready. */
  donationUrl: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [title, setTitle] = useState(idea.length <= 60 ? idea : "");
  const [when, setWhen] = useState(date);
  const [where, setWhere] = useState("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    void document.fonts.ready.then(() => {
      if (current && canvas.current) draw(canvas.current, { club: team, project, url: donationUrl, title, when, where, details });
    });
    return () => { current = false; };
  }, [team, project, donationUrl, title, when, where, details]);

  function save() {
    setError("");
    canvas.current?.toBlob(blob => {
      if (!blob) return setError("Couldn't make the picture. Take a screenshot of the poster instead.");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${slugifySegment(team) || "club"}-poster.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    }, "image/png");
  }

  return (
    <div className="mt-5 grid items-start gap-6 md:grid-cols-2">
      <div className="flex flex-col gap-5">
        <Input label="What's happening?" name="title" value={title} maxLength={80} placeholder="Movie night" onChange={e => setTitle(e.target.value)} />
        <Input label="When?" name="when" value={when} maxLength={80} placeholder="Friday, February 5, 6 to 8 p.m." onChange={e => setWhen(e.target.value)} />
        <Input label="Where?" name="where" value={where} maxLength={80} placeholder="School gym" onChange={e => setWhere(e.target.value)} />
        <Textarea label="Anything else? (optional)" name="details" rows={3} value={details} maxLength={240} placeholder="Tickets are $5. Bring a blanket!" onChange={e => setDetails(e.target.value)} />
        <div>
          <Button onClick={save}>Download poster</Button>
          <p className="mt-2 text-sm text-muted-foreground">It saves as a picture that fits on a regular sheet of paper. You can print it or post it.</p>
          {error ? <p role="alert" className="mt-2 text-sm text-destructive">{error}</p> : null}
        </div>
        {donationUrl ? null : <p className="text-sm text-muted-foreground">Make your club&apos;s page first and we&apos;ll add a code people can scan to give.</p>}
      </div>
      <canvas ref={canvas} width={WIDTH} height={HEIGHT} role="img"
        aria-label={`Poster preview: ${[team, title, when, where, details].filter(Boolean).join(", ")}`} className="h-auto w-full rounded-lg border border-border" />
    </div>
  );
}
