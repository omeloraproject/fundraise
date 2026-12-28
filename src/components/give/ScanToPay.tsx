"use client";
import { useState } from "react";
import { Button, QRCode } from "@omelora/sunrise";

const AMOUNTS = [5, 10, 25, 50];

/** A code to hold up on a laptop at a table. Phones don't see it, since they're already on the page. */
export function ScanToPay({ url, kind, label }: { url: string; kind: string; label?: string }) {
  const [amount, setAmount] = useState<number | null>(null), gift = kind === "donation";
  return (
    <div className="mt-3 flex flex-col items-center gap-3 rounded-2xl bg-muted p-5 text-center [@media(pointer:coarse)]:hidden">
      <QRCode value={amount ? `${url}?amount=${amount}` : url} size={176} label="Code to pay on a phone" />
      <p className="text-base font-medium">{label ?? (gift ? (amount ? `Scan to give $${amount}` : "Scan to give any amount") : kind === "ticketed" ? "Scan to get tickets" : "Scan to order")}</p>
      {gift ? <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Amount in the code">
        {[...AMOUNTS, null].map((a) => <Button key={a ?? "any"} size="sm" variant={a === amount ? "primary" : "outline"} aria-pressed={a === amount} onClick={() => setAmount(a)}>{a ? `$${a}` : "Any"}</Button>)}
      </div> : null}
    </div>
  );
}
