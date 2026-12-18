import { ReviewPage } from "@omelora/sunrise";

/** Shows the moment someone clicks, while the page loads. */
export default function Loading() {
  return (
    <ReviewPage width="md">
      <div role="status" className="space-y-6">
        <span className="sr-only">Loading</span>
        <div className="h-8 w-40 animate-pulse rounded-md bg-muted" />
        <div className="h-56 animate-pulse rounded-xl bg-muted" />
        <div className="h-32 animate-pulse rounded-xl bg-muted" />
      </div>
    </ReviewPage>
  );
}
