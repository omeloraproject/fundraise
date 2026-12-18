export type ClubProgress = {
  kickoffBooked: boolean;
  kickoffDone: boolean;
  /** "2027-02-05", or empty if they haven't picked one. */
  eventDate: string;
  hasIdea: boolean;
  hasPage: boolean;
  raised: number;
  /** They told us how the event went. `toSend` is what they have left to send us. */
  resultsSent: boolean;
  toSend: number;
  fundsSubmitted: boolean;
  /** An admin confirmed that this fundraiser is off. */
  cancelled: boolean;
  /** Today in New York, and the project's last day. */
  today: string;
  projectEnd: string;
};

export type Step = "make-page" | "book-kickoff" | "pick-date" | "share" | "results" | "send-funds" | "all-set" | "done" | "cancelled";

/** The one thing a club should do now. */
export function nextStep(c: ClubProgress): Step {
  if (c.fundsSubmitted) return "done";
  if (c.cancelled) return "cancelled";
  // Once the event or the project is over: how it went, then the money.
  const over = (c.eventDate && c.eventDate < c.today) || (c.projectEnd && c.projectEnd < c.today);
  if (over) {
    if (!c.hasPage) return "make-page";
    if (!c.resultsSent) return "results";
    return c.toSend > 0 ? "send-funds" : "all-set";
  }
  if (!c.kickoffBooked && !c.kickoffDone) return "book-kickoff";
  if (!c.eventDate) return "pick-date";
  return c.hasPage ? "share" : "make-page";
}

/** The whole path, so a club can see how far along it is. */
export function checklist(c: ClubProgress) {
  return [
    { label: "Sign up your club", done: true },
    { label: "Book your kickoff call", done: c.kickoffBooked || c.kickoffDone },
    { label: "Meet with us (we check this off)", done: c.kickoffDone },
    { label: "Pick your date", done: !!c.eventDate },
    { label: "Pick your idea", done: c.hasIdea },
    { label: "Get your first gift", done: c.raised > 0 },
    { label: "Tell us how it went", done: c.resultsSent },
    { label: "Send in what you raised", done: c.fundsSubmitted },
  ];
}
