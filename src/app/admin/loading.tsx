import { ReviewPage, TableSkeleton } from "@omelora/sunrise";

export default function Loading() {
  return (
    <ReviewPage>
      <div className="h-8 w-40 animate-pulse rounded-md bg-muted" />
      <TableSkeleton rows={6} />
    </ReviewPage>
  );
}
