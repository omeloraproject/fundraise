"use client";
import { useEffect, useState } from "react";
import { Notice } from "@omelora/sunrise";
import { GivebutterScript } from "./GivebutterScript";
import { ensureGivebutterEventBridge } from "@/lib/givebutter-events";

/**
 * A club's Givebutter form. The thank-you only means the browser saw a payment.
 * The gift counts once Givebutter confirms it to us.
 */
export function GiveForm({ code }: { code: string }) {
  const [given, setGiven] = useState(false);

  useEffect(() => {
    const givebutter = ensureGivebutterEventBridge();
    givebutter("addEventListener", givebutter.EVENT.DONATION.COMPLETE, () => setGiven(true));
  }, []);

  return (
    <div className="space-y-4">
      <GivebutterScript />
      {given ? <Notice tone="success">Thank you! This will show up on the page in a few minutes.</Notice> : null}
      <div className="[&_givebutter-giving-form]:block [&_givebutter-giving-form]:w-full">
        <givebutter-giving-form campaign={code} />
      </div>
    </div>
  );
}
