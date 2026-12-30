import "server-only";

const API_URL = process.env.GIVEBUTTER_API_URL || "https://api.givebutter.com/v1";

async function call(path: string, init?: { method: string; body: unknown }) {
  const key = process.env.GIVEBUTTER_API_KEY;
  if (!key) throw new Error("GIVEBUTTER_API_KEY is not set");
  const res = await fetch(API_URL + path, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Bearer ${key}`, Accept: "application/json", "Content-Type": "application/json" },
    body: init ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Givebutter ${path} failed (${res.status}): ${await res.text()}`);
  const body = (await res.json()) as Record<string, unknown>;
  return (body.data ?? body) as Record<string, unknown>;
}

/**
 * Make a donation form for one club. Every gift to it belongs to that club, and
 * donors can't change that. It stays off Omelora's public Givebutter page.
 */
export async function createForm(title: string): Promise<{ id: string; code: string }> {
  const form = await call("/campaigns", {
    method: "POST",
    body: {
      type: "collect",
      title: title.slice(0, 150),
      settings: [
        { name: "hide_fund", value: true },
        { name: "disable_team_fundraising", value: true },
        // Tips stay on. Without them, Givebutter charges us a platform fee.
        { name: "remove_tips_increase_fee", value: false },
      ],
    },
  });
  const id = String(form?.id ?? "");
  const code = String(form?.code ?? "");
  if (!id || !code) throw new Error("Givebutter didn't return the new form");
  await call(`/campaigns/${encodeURIComponent(id)}`, { method: "PATCH", body: { published: true, public: false } });
  return { id, code };
}

/** A payment straight from Givebutter, or null if it doesn't exist. */
export const getTransaction = (id: string) => call(`/transactions/${encodeURIComponent(id)}`);
