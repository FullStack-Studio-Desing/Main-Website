"use client";

import { useState } from "react";
import { ArrowUpToLine, AtSign, Mail, Phone, Plus, Star, Trash2, UserPlus } from "lucide-react";
import type {
  ClientContact,
  ClientContactKind,
  ClientPerson,
  ClientRecord,
} from "@/lib/portal/types";
import { personNameFromLabel } from "@/lib/portal/access";
import { clientPersonRoles } from "@/lib/portal/validators";
import { roleChip } from "@/components/studio/portal/tones";
import { initials } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Shared by the admin client form and the portal company editor. Field names
// match parseClientContacts / parseClientPeople in validators.ts.

type ContactDraft = {
  key: string;
  kind: ClientContactKind;
  value: string;
  label: string;
};

type PersonDraft = {
  key: string;
  name: string;
  email: string;
  phone: string;
  role: string;
};

// Seeded rows use stable keys so server and client markup match; newKey()
// only runs in click handlers for rows added in the browser.
function newKey() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function seedContacts(client?: ClientRecord): ContactDraft[] {
  const source = client?.contacts?.length
    ? client.contacts
    : client
      ? ([
          client.email
            ? ({ kind: "email", value: client.email, label: null } as Pick<
                ClientContact,
                "kind" | "value" | "label"
              >)
            : null,
          client.phone
            ? ({ kind: "phone", value: client.phone, label: null } as Pick<
                ClientContact,
                "kind" | "value" | "label"
              >)
            : null,
        ].filter(Boolean) as Pick<ClientContact, "kind" | "value" | "label">[])
      : [];

  if (source.length === 0) {
    return [
      { key: "seed-contact-0", kind: "email", value: "", label: "" },
      { key: "seed-contact-1", kind: "phone", value: "", label: "" },
    ];
  }

  return source.map((contact, index) => ({
    key: `seed-contact-${index}`,
    kind: contact.kind,
    value: contact.value,
    label: contact.label ?? "",
  }));
}

function seedPeople(client?: ClientRecord): PersonDraft[] {
  const source = client?.people?.length
    ? client.people
    : client
      ? ([
          {
            name: client.contact_name,
            email: client.email,
            phone: client.phone,
            role: "Owner",
          } as Pick<ClientPerson, "name" | "email" | "phone" | "role">,
        ])
      : [];

  if (source.length === 0) {
    return [{ key: "seed-person-0", name: "", email: "", phone: "", role: "Owner" }];
  }

  return source.map((person, index) => ({
    key: `seed-person-${index}`,
    name: person.name,
    email: person.email ?? "",
    phone: person.phone ?? "",
    role: person.role,
  }));
}

/** A contact row with a label that reads like someone's name belongs in People. */
const looksLikePerson = (contact: ContactDraft) => contact.value.trim() !== "" && personNameFromLabel(contact.label) !== null;

/**
 * People (name, email, phone, role) and shared emails/phones, edited together so a contact row
 * can move into People. Posts person_* and contact_* fields (parseClientPeople / parseClientContacts).
 */
export function ContactsEditor({
  client,
  peopleDescription = "Everyone you work with there. Add an email to give them an app login later.",
  contactsDescription = "Shared inboxes and office lines that aren't one person.",
}: {
  client?: ClientRecord;
  peopleDescription?: string;
  contactsDescription?: string;
}) {
  const [people, setPeople] = useState<PersonDraft[]>(() => seedPeople(client));
  // Blank starter rows aren't needed here: People is where most contacts go.
  const [contacts, setContacts] = useState<ContactDraft[]>(() =>
    seedContacts(client).filter((contact) => contact.value || contact.label),
  );
  const updatePerson = (index: number, patch: Partial<PersonDraft>) =>
    setPeople((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  const updateContact = (index: number, patch: Partial<ContactDraft>) =>
    setContacts((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const toPerson = (contact: ContactDraft): PersonDraft => ({
    key: newKey(),
    name: contact.label.trim(),
    email: contact.kind === "email" ? contact.value : "",
    phone: contact.kind === "phone" ? contact.value : "",
    role: "",
  });
  /** Moves contact rows into People; an empty seeded person row is replaced rather than kept. */
  const moveToPeople = (keys: string[]) => {
    const moving = contacts.filter((contact) => keys.includes(contact.key));
    setContacts((rows) => rows.filter((row) => !keys.includes(row.key)));
    setPeople((rows) => {
      const kept = rows.filter((row) => row.name.trim() || row.email.trim() || row.phone.trim());
      return [...kept, ...moving.map(toPerson)];
    });
  };
  const personLike = contacts.filter(looksLikePerson);

  return (
    <>
      <Card>
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
          <div className="space-y-1.5">
            <CardTitle className="text-base">People</CardTitle>
            <CardDescription>{peopleDescription}</CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setPeople((rows) => [...rows, { key: newKey(), name: "", email: "", phone: "", role: rows.length ? "" : "Owner" }])
            }
          >
            <UserPlus />
            Add person
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="hidden grid-cols-[2.25rem_minmax(0,1.1fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,0.8fr)_4.5rem] gap-2 px-2 text-xs font-medium text-muted-foreground lg:grid">
            <span />
            <span>Name</span>
            <span>Email</span>
            <span>Phone</span>
            <span>Role</span>
            <span />
          </div>
          {people.map((person, index) => {
            const primary = index === 0;
            const email = person.email.trim().toLowerCase();
            const sameAs = email ? people.slice(0, index).find((other) => other.email.trim().toLowerCase() === email) : undefined;
            return (
              <div key={person.key} className="space-y-1">
                <div
                  className={cn(
                    "grid items-center gap-2 rounded-xl border p-2 lg:grid-cols-[2.25rem_minmax(0,1.1fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,0.8fr)_4.5rem]",
                    sameAs ? "border-destructive/60" : primary ? "border-emerald-500/40 bg-emerald-500/[0.04]" : "bg-muted/20",
                  )}
                >
                  <div className="flex items-center gap-2 lg:contents">
                    <span
                      aria-hidden
                      title={primary ? "Primary contact" : undefined}
                      className={cn(
                        "relative flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                        roleChip(person.role),
                      )}
                    >
                      {person.name.trim() ? initials(person.name) : <AtSign className="size-4" />}
                      {primary ? (
                        <Star className="absolute -right-1 -top-1 size-3.5 fill-emerald-500 text-emerald-500" />
                      ) : null}
                    </span>
                    <span className="text-sm font-medium lg:hidden">
                      {person.name.trim() || "New person"}
                      {primary ? <span className="ml-2 text-xs font-normal text-emerald-600 dark:text-emerald-400">Primary</span> : null}
                    </span>
                  </div>
                  <Input
                    name="person_name"
                    required={primary}
                    maxLength={120}
                    value={person.name}
                    placeholder="Full name"
                    aria-label="Full name"
                    onChange={(event) => updatePerson(index, { name: event.target.value })}
                  />
                  <Input
                    name="person_email"
                    type="email"
                    maxLength={120}
                    value={person.email}
                    placeholder="Email"
                    aria-label="Email"
                    autoComplete="off"
                    onChange={(event) => updatePerson(index, { email: event.target.value })}
                  />
                  <Input
                    name="person_phone"
                    type="tel"
                    maxLength={40}
                    value={person.phone}
                    placeholder="Phone"
                    aria-label="Phone"
                    autoComplete="off"
                    onChange={(event) => updatePerson(index, { phone: event.target.value })}
                  />
                  <Input
                    name="person_role"
                    list="person-roles"
                    maxLength={80}
                    value={person.role}
                    placeholder="Role (optional)"
                    aria-label="Role"
                    onChange={(event) => updatePerson(index, { role: event.target.value })}
                  />
                  <div className="flex justify-end gap-0.5">
                    {!primary ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground"
                        title="Make primary contact"
                        aria-label={`Make ${person.name || "this person"} the primary contact`}
                        onClick={() => setPeople((rows) => [rows[index], ...rows.filter((_, i) => i !== index)])}
                      >
                        <ArrowUpToLine />
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      disabled={people.length <= 1}
                      aria-label={`Remove ${person.name || "person"}`}
                      onClick={() => setPeople((rows) => rows.filter((_, i) => i !== index))}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                {sameAs ? (
                  <p className="px-2 text-xs text-destructive">
                    Same email as {sameAs.name.trim() || "another person"}. Each person needs their own email to sign in; leave this one blank if
                    they share an inbox.
                  </p>
                ) : null}
              </div>
            );
          })}
          <datalist id="person-roles">
            {clientPersonRoles.map((role) => (
              <option key={role} value={role} />
            ))}
          </datalist>
          <p className="px-1 text-xs text-muted-foreground">
            The first person (<Star className="inline size-3 fill-emerald-500 text-emerald-500" />) is the primary contact. Email or phone,
            or both.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
          <div className="space-y-1.5">
            <CardTitle className="text-base">Shared emails and phones</CardTitle>
            <CardDescription>{contactsDescription}</CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setContacts((rows) => [...rows, { key: newKey(), kind: "email", value: "", label: "" }])}
          >
            <Plus />
            Add shared contact
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {personLike.length >= 2 ? (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-sky-500/30 bg-sky-500/5 p-3 text-sm">
              <UserPlus className="size-4 shrink-0 text-sky-600 dark:text-sky-400" />
              <p className="min-w-0 flex-1 text-muted-foreground">
                {personLike.length} of these look like people. Move them to People so each one has a name, email, and phone.
              </p>
              <Button type="button" size="sm" onClick={() => moveToPeople(personLike.map((contact) => contact.key))}>
                Move {personLike.length} to People
              </Button>
            </div>
          ) : null}
          {contacts.length === 0 ? (
            <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
              None yet. Add one for a shared inbox or office line.
            </p>
          ) : null}
          {contacts.map((contact, index) => (
            <div
              key={contact.key}
              className="grid items-center gap-2 rounded-lg border bg-muted/20 p-2 sm:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_auto]"
            >
              <input type="hidden" name="contact_kind" value={contact.kind} />
              <div role="radiogroup" aria-label="Contact type" className="inline-flex w-fit rounded-md border bg-background p-0.5">
                {(["email", "phone"] as const).map((kind) => {
                  const Icon = kind === "email" ? Mail : Phone;
                  const active = contact.kind === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => updateContact(index, { kind })}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors",
                        active
                          ? kind === "email"
                            ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                            : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Icon className="size-3.5" />
                      {kind === "email" ? "Email" : "Phone"}
                    </button>
                  );
                })}
              </div>
              <Input
                name="contact_value"
                type={contact.kind === "email" ? "email" : "tel"}
                maxLength={120}
                value={contact.value}
                placeholder={contact.kind === "email" ? "hello@company.com" : "+52 55 1234 5678"}
                onChange={(event) => updateContact(index, { value: event.target.value })}
                autoComplete="off"
                aria-label={contact.kind === "email" ? "Email" : "Phone"}
              />
              <Input
                name="contact_label"
                maxLength={80}
                placeholder="Label: General, Office…"
                value={contact.label}
                onChange={(event) => updateContact(index, { label: event.target.value })}
                aria-label="Label"
              />
              <div className="flex justify-end gap-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground"
                  title="This is a person: move to People"
                  aria-label="Move to People"
                  disabled={!contact.value.trim()}
                  onClick={() => moveToPeople([contact.key])}
                >
                  <UserPlus />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => setContacts((rows) => rows.filter((_, i) => i !== index))}
                  aria-label="Remove contact"
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );
}
