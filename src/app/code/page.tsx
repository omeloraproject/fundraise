"use client";
import { FundraiseAuthCard } from "@/components/signup/FundraiseAuthCard";
import { useEffect, useState } from "react";
import { CodeForm } from "@/components/CodeForm";

/**
 * Where the link under the code in our email opens, for people who closed the page.
 * The code is filled in, but they press the button: school mail filters open every link, and that would use it up.
 * The details come after the "#", which browsers never send to a server, so codes stay out of logs.
 */
export default function CodePage() {
  const [details, setDetails] = useState<{ email: string; code: string; next: string } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.hash.slice(1));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDetails({ email: q.get("email") ?? "", code: (q.get("code") ?? "").replace(/\D/g, "").slice(0, 6), next: q.get("next") ?? "" });
  }, []);
  return (
    <FundraiseAuthCard title="Enter your code">
      {details ? <CodeForm {...details} /> : null}
    </FundraiseAuthCard>
  );
}
