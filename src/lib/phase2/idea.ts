/** What we save when a club signs up without an idea. */
export const NO_IDEA = "We're not sure yet";
/** The club's idea, or empty if it hasn't picked one. */
export const realIdea = (idea: string) => idea.trim().replace(/’/g, "'").toLowerCase() === NO_IDEA.toLowerCase() ? "" : idea.trim();
