/** What a club asked us for on "Something changed?". Reads a Teams History record. */
export function requestsFor(fields: Record<string, unknown>) {
  const text = (name: string) => typeof fields[name] === "string" ? fields[name] as string : "";
  const cancelled = text("Cancelled");
  return {
    /** Set while the club is waiting to hear back. */
    help: text("Help Asked") && !text("Help Handled") ? { note: text("Help Request"), askedOn: text("Help Asked") } : null,
    /** Set until an admin confirms the cancellation or keeps the fundraiser going. */
    cancel: text("Cancel Asked") && !cancelled ? { note: text("Cancel Reason"), askedOn: text("Cancel Asked") } : null,
    /** The day an admin confirmed it, or empty. */
    cancelled,
    cancelReason: cancelled ? text("Cancel Reason") : "",
  };
}
export type Requests = ReturnType<typeof requestsFor>;
