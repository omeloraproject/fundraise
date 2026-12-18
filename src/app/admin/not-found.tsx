import Link from "next/link";
import { EmptyState, ReviewPage, buttonClasses } from "@omelora/sunrise";

export default function AdminNotFound() {
  return (
    <ReviewPage>
      <EmptyState>We can&apos;t find that. It may have been removed in Airtable.</EmptyState>
      <div className="text-center"><Link href="/admin" className={buttonClasses()}>Go to Overview</Link></div>
    </ReviewPage>
  );
}
