"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button, useToast } from "@omelora/sunrise";

export function CopyButton({ text, label, variant = "outline" }: {
  text: string;
  label: string;
  variant?: "primary" | "outline";
}) {
  const { push } = useToast();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      push("Couldn't copy. Select the text and copy it yourself.", "error");
    }
  }

  return (
    <Button variant={variant} size="sm" className="whitespace-nowrap" onClick={() => void copy()}>
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : label}
    </Button>
  );
}
