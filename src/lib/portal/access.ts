import type { ClientRecord, PortalLogin } from "@/lib/portal/types";

/** Someone at the client who could sign in to the app: an email from the main contact, people, or contacts. */
export type AccessCandidate = {
  email: string;
  name: string | null;
  /** Where the email came from: "Main contact", a person's role, or the contact label. */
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

/** Every distinct email on the client record, marked with whether it already has an app login. */
export function accessCandidates(client: ClientRecord, logins: PortalLogin[]): AccessCandidate[] {
  const withLogin = new Set(logins.map((login) => login.email.toLowerCase()));
  const seen = new Map<string, AccessCandidate>();
  const add = (email: string | null | undefined, name: string | null, detail: string) => {
    const key = email?.trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.set(key, { email: key, name, detail, hasLogin: withLogin.has(key) });
  };
  add(client.email, client.contact_name || null, "Main contact");
  for (const person of client.people ?? []) add(person.email, person.name, person.role || "Person");
  for (const contact of client.contacts ?? []) {
    if (contact.kind === "email") add(contact.value, personNameFromLabel(contact.label), contact.label || "Company email");
  }
  return [...seen.values()];
}

export const hasLoginFor = (logins: PortalLogin[], email: string | null | undefined) =>
  Boolean(email && logins.some((login) => login.email.toLowerCase() === email.trim().toLowerCase()));
