export const FUNDRAISE_GOAL_USD = 100;

export const LOGO_URL =
  "https://images.fillout.com/orgid-737092/flowpublicid-uti4bix9xv/widgetid-default/uLyhUKhp6oTaSjVFoLd2M8/LOGO.png";

export const SOCIAL_LINKS = {
  instagram: "https://www.instagram.com/omeloraproject",
  linkedin: "https://www.linkedin.com/company/omelora",
  tiktok: "https://www.tiktok.com/@omeloraproject",
  email: "mailto:contact@omelora.org",
} as const;

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

/** Compact relative time for recent donation rows. */
export function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "";

  const seconds = Math.round((Date.now() - then) / 1000);
  if (seconds < 45) return "just now";
  if (seconds < 90) return "1 minute ago";

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minutes ago`;
  if (minutes < 90) return "1 hour ago";

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hours ago`;
  if (hours < 36) return "1 day ago";

  const days = Math.round(hours / 24);
  if (days < 30) return `${days} days ago`;

  const months = Math.round(days / 30);
  if (months < 12) return months === 1 ? "1 month ago" : `${months} months ago`;

  const years = Math.round(days / 365);
  return years === 1 ? "1 year ago" : `${years} years ago`;
}

export function donorInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0 || name === "Anonymous") return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 1).toUpperCase();
  return `${parts[0]!.slice(0, 1)}${parts[parts.length - 1]!.slice(0, 1)}`.toUpperCase();
}

const AVATAR_COLORS = [
  "bg-sunrise-500",
  "bg-pink-500",
  "bg-navy-700",
  "bg-sunrise-600",
  "bg-pink-600",
] as const;

export function avatarColorForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash + name.charCodeAt(i) * (i + 1)) % AVATAR_COLORS.length;
  }
  return AVATAR_COLORS[hash] ?? AVATAR_COLORS[0];
}

/** "2027-01-01" as "January 1, 2027". */
export function longDate(date: string, style: "long" | "short" = "long") {
  if (!/^\d{4}-\d{2}-\d{2}/.test(date)) return "";
  // A plain date has no time zone. A time, like a gift's, is shown as New York's date.
  return new Intl.DateTimeFormat("en-US", {
    month: style, day: "numeric", year: "numeric", timeZone: date.includes("T") ? "America/New_York" : "UTC"
  }).format(new Date(date));
}

/** "Pick a day from January 1 to February 28, 2027." */
export function dateRange(min: string, max: string) {
  const [from, to] = [longDate(min), longDate(max)];
  if (!from || !to) return from ? `Pick a day from ${from} on.` : "";
  return `Pick a day from ${min.slice(0, 4) === max.slice(0, 4) ? from.replace(/, \d{4}$/, "") : from} to ${to}.`;
}

/** Dollars typed into a box, like "250", "$12.50" or "1,200". Null if it isn't an amount. */
export function parseDollars(typed: string): number | null {
  const text = typed.trim().replace(/^\$\s*/, "").replace(/,(?=\d{3}(\D|$))/g, "");
  return /^\d+(\.\d{1,2})?$/.test(text) && Number(text) <= 1_000_000 ? Number(text) : null;
}

/** Slugify a name segment: lowercase, non-alphanumerics → hyphens. */
export function slugifySegment(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
