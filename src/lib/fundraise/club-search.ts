/** Find clubs by name, even with a typo. */
const plain = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ'’]/g, "").replace(/[^a-z0-9]+/g, " ").trim()
  .replace(/\bhigh school\b/g, "hs");
/** Words people add or leave out. They help the order but never hide a club. */
const EXTRA = new Set(["hs", "high", "school", "the", "of", "at", "club", "chapter"]);

/** How many letters to change, add, drop or swap to turn one word into the other. Stops counting past `max`. */
function typos(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [], last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    if (Math.min(...row) > max) return max + 1;
    [before, last] = [last, row];
  }
  return last[b.length];
}

/** 0 for the same word, 1 for the start of it, more for typos, or null if it isn't that word. */
function closeness(typed: string, word: string): number | null {
  if (word === typed) return 0;
  if (word.startsWith(typed)) return 1;
  const max = typed.length >= 7 ? 2 : typed.length >= 4 ? 1 : 0;
  if (!max || /^\d+$/.test(typed)) return null;
  // They may not have finished the word, so compare the same amount of it too.
  const n = Math.min(typos(typed, word, max), ...[-1, 0, 1].map(d => typos(typed, word.slice(0, typed.length + d), max)));
  return n <= max ? 1 + n * 3 : null;
}

export function searchClubs<T extends { name: string; location: string }>(clubs: T[], query: string, limit = 8): T[] {
  const words = plain(query).split(" ").filter(Boolean);
  if (words.join("").length < 2) return [];
  const needed = words.filter(w => !EXTRA.has(w));
  const found: { club: T; score: number }[] = [];
  for (const club of clubs) {
    const parts = plain(`${club.name} ${club.location}`).split(" ");
    let score = 0, ok = true;
    for (const w of words) {
      const best = parts.reduce<number | null>((b, p) => { const c = closeness(w, p); return c === null ? b : b === null ? c : Math.min(b, c); }, null);
      if (best !== null) score += best;
      else if (EXTRA.has(w) && needed.length) score += 0.5;
      else { ok = false; break; }
    }
    if (ok) found.push({ club, score });
  }
  // With an exact match around, guesses only get in the way.
  const sure = found.filter(f => f.score < 4);
  return (sure.length ? sure : found).sort((a, b) => a.score - b.score).slice(0, limit).map(f => f.club);
}
