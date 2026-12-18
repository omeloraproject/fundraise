"use client";
import { useState } from "react";
import { Share2 } from "lucide-react";
import { Button } from "@omelora/sunrise";

/** Opens the phone's share menu, or copies the link where there isn't one. */
export function ShareButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    try {
      if (navigator.share) return await navigator.share({ url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* They closed the share menu. */ }
  }

  return <Button variant="outline" className="w-full" onClick={() => void share()}><Share2 className="h-4 w-4" /> {copied ? "Link copied" : "Share this page"}</Button>;
}
