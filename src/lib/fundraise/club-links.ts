/**
 * A club's sign-up link ends in its Recruitments record ID without "rec".
 * There is nothing to create or store, so every targeted club already has one.
 */
export const SITE = "https://fundraise.omelora.org";

/** Each project's page is on omelora.org, and clubs sign up there. It sends record IDs on to the page's full address. */
const PROJECT_PAGES = "https://www.omelora.org/projects/";
export const projectPageUrl = (projectId: string, code?: unknown) => {
  const url = new URL(encodeURIComponent(projectId), PROJECT_PAGES);
  url.searchParams.set("register", "true");
  if (isClubCode(code)) url.searchParams.set("team", code);
  return url.toString();
};

export const clubLink = (recruitmentId: string) => `${SITE}/join/${recruitmentId.slice(3)}`;

/** A club's public fundraising page. */
export const clubPagePath = (slug: string) => `/give/${slug}`;
export const clubPageUrl = (slug: string) => SITE + clubPagePath(slug);

/**
 * A club's private link to tell us how its event went, for projects that are over.
 * It ends in the Teams History record ID without "rec". Anyone with it can answer for the club.
 */
export const resultsPath = (participationId: string) => `/results/${participationId.slice(3)}`;
export const resultsUrl = (participationId: string) => SITE + resultsPath(participationId);

export const isClubCode = (code: unknown): code is string =>
  typeof code === "string" && /^[a-zA-Z0-9]{14}$/.test(code);

/** "?club=…" to carry the link through sign-in, or nothing. */
export const clubQuery = (code: unknown) => isClubCode(code) ? "?club=" + code : "";
