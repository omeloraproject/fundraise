"use client";
import { startTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, EmptyState, ReviewPage } from "@omelora/sunrise";

/** Shown if a page can't load, most likely because Airtable didn't answer. */
export default function AdminError({ reset }: { reset: () => void }) {
  const router = useRouter();
  const retry = () => startTransition(() => { router.refresh(); reset(); });

  return (
    <ReviewPage>
      <EmptyState>Couldn&apos;t load this page. Airtable may be busy, so give it a minute.</EmptyState>
      <div className="text-center"><Button onClick={retry}>Try again</Button></div>
    </ReviewPage>
  );
}
