"use client";
import { useState, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { FundraiserButton, Notice } from "@omelora/sunrise";
import { cartQuery, MOST } from "@/lib/fundraise/order";
import { ScanToPay } from "./ScanToPay";

type Item = { id: string; name: string; priceCents: number; left: number | null };
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
const step = "flex size-11 items-center justify-center rounded-full border border-border bg-background disabled:opacity-40";

/** Pick how many. The button and the code both open Stripe on exactly that total. */
export function OrderForm({ path, url, kind, items, trouble, children }: { path: string; url: string; kind: string; items: Item[]; trouble?: string; children: ReactNode }) {
  // With one thing to buy, start with one of it.
  const [picked, setPicked] = useState<Record<string, number>>(() => items.length === 1 && items[0].left !== 0 ? { [items[0].id]: 1 } : {});
  const query = cartQuery(items, picked);
  const total = items.reduce((n, i) => n + i.priceCents * (picked[i.id] ?? 0), 0), set = (id: string, n: number) => setPicked((now) => ({ ...now, [id]: n }));
  return (
    <div className="flex flex-col gap-3">
      {trouble ? <Notice tone="warning">{trouble}</Notice> : null}
      <ul className="flex flex-col gap-3">
        {items.map((i) => { const n = picked[i.id] ?? 0, most = Math.min(MOST, i.left ?? MOST); return (
          <li key={i.id} className="flex items-center justify-between gap-3">
            <span className="min-w-0"><span className="block text-base font-medium">{i.name}</span><span className="text-base text-muted-foreground">{most ? money(i.priceCents) : "Sold out"}</span></span>
            {most ? <span className="flex shrink-0 items-center gap-2" role="group" aria-label={`How many: ${i.name}`}>
              <button type="button" className={step} aria-label={`One less: ${i.name}`} disabled={n <= 0} onClick={() => set(i.id, n - 1)}><Minus className="size-4" /></button>
              <span className="w-7 text-center text-lg font-medium tabular-nums" aria-live="polite">{n}</span>
              <button type="button" className={step} aria-label={`One more: ${i.name}`} disabled={n >= most} onClick={() => set(i.id, n + 1)}><Plus className="size-4" /></button>
            </span> : null}
          </li>); })}
      </ul>
      {total ? <><FundraiserButton href={`${path}?${query}`}>{kind === "ticketed" ? "Get tickets" : "Order now"} · {money(total)}</FundraiserButton><p className="text-center text-base text-muted-foreground">You&apos;ll pay on Stripe, our secure checkout.</p></> : <p className="rounded-2xl bg-muted p-4 text-center text-base">Pick how many you want to see the total.</p>}
      {children}
      {total ? <ScanToPay url={`${url}?${query}`} kind={kind} label={`Scan to pay ${money(total)}`} /> : null}
    </div>
  );
}
