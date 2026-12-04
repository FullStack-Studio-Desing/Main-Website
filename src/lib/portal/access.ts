import type { ClientRecord, PortalLogin } from "@/lib/portal/types";

/** A person at the client who could sign in to the app. Only people get logins, not shared emails. */
export type AccessCandidate = {
  email: string;
  name: string | null;
  /** The person's role. */
  detail: string;
  hasLogin: boolean;
};

// Labels that name a shared line rather than a person ("Main Email", "Office").
const SHARED_LABEL = /\b(main|general|office|info|billing|support|sales|inbox|front|desk|team|company|email|phone|line|whatsapp)\b/i;

/** A contact label that reads like someone's name ("Bellabeth Matos"), or null ("Main Email", "Office"). */
export function personNameFromLabel(label: string | null | undefined) {
  const value = label?.trim() ?? "";
  if (value.split(/\s+/).length < 2 || SHARED_LABEL.test(value)) return null;
  return value;
}

/**
 * People with an email, marked with whether they already have an app login. A login belongs to
 * one email, so a repeated email counts once (the first person listed).
 */
export function accessCandidates(client: ClientRecord, logins: PortalLogin[]): AccessCandidate[] {
  const withLogin = new Set(logins.map((login) => login.email.toLowerCase()));
  const seen = new Map<string, AccessCandidate>();
  for (const person of client.people ?? []) {
    const key = person.email?.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.set(key, { email: key, name: person.name, detail: person.role || "Person", hasLogin: withLogin.has(key) });
  }
  return [...seen.values()];
}

/** For each person whose email an earlier person already uses: that earlier person's name, by person id. */
export function sharedEmailOwners(people: { id: string; name: string; email: string | null }[]) {
  const first = new Map<string, string>();
  const shared: Record<string, string> = {};
  for (const person of people) {
    const key = person.email?.trim().toLowerCase();
    if (!key) continue;
    const owner = first.get(key);
    if (owner) shared[person.id] = owner;
    else first.set(key, person.name);
  }
  return shared;
}

export const hasLoginFor = (logins: PortalLogin[], email: string | null | undefined) =>
  Boolean(email && logins.some((login) => login.email.toLowerCase() === email.trim().toLowerCase()));
