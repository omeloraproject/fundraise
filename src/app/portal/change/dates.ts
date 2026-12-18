/** The days an event can move to: from today, and inside the project's dates. */
export function eventDates(start: string, end: string, today: string) {
  return { min: start > today ? start : today, max: end };
}
