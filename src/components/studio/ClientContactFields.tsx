"use client";

import { useState } from "react";
import { ArrowUpToLine, AtSign, Mail, Phone, Plus, Star, Trash2, UserPlus } from "lucide-react";
import type {
  ClientContact,
  ClientContactKind,
  ClientPerson,
  ClientRecord,
} from "@/lib/portal/types";
import { clientPersonRoles } from "@/lib/portal/validators";
import { roleChip } from "@/components/studio/portal/tones";
import { Field, initials } from "@/components/studio/ui";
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

/** Repeating email/phone rows. Posts contact_kind, contact_value, contact_label. */
export function ContactMethodsCard({
  client,
  description = "Company emails and phones — general inbox, office line, etc.",
}: {
  client?: ClientRecord;
  description?: string;
}) {
  const [contacts, setContacts] = useState<ContactDraft[]>(() => seedContacts(client));
  const update = (index: number, patch: Partial<ContactDraft>) =>
    setContacts((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
        <div className="space-y-1.5">
          <CardTitle className="text-base">Contact methods</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setContacts((rows) => [...rows, { key: newKey(), kind: "email", value: "", label: "" }])
          }
        >
          <Plus />
          Add contact
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {contacts.length === 0 ? (
          <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
            No extra emails or phones. Add one if there&apos;s a shared inbox or office line.
          </p>
        ) : null}
        {contacts.map((contact, index) => (
          <div
            key={contact.key}
            className="grid items-center gap-2 rounded-lg border bg-muted/20 p-2 sm:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_auto]"
          >
            <input type="hidden" name="contact_kind" value={contact.kind} />
            <div
              role="radiogroup"
              aria-label="Contact type"
              className="inline-flex w-fit rounded-md border bg-background p-0.5"
            >
              {(["email", "phone"] as const).map((kind) => {
                const Icon = kind === "email" ? Mail : Phone;
                const active = contact.kind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => update(index, { kind })}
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
              onChange={(event) => update(index, { value: event.target.value })}
              autoComplete="off"
              aria-label={contact.kind === "email" ? "Email" : "Phone"}
            />
            <Input
              name="contact_label"
              maxLength={80}
              placeholder="Label (optional): General, Office…"
              value={contact.label}
              onChange={(event) => update(index, { label: event.target.value })}
              aria-label="Label"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="justify-self-end text-muted-foreground hover:text-destructive"
              onClick={() => setContacts((rows) => rows.filter((_, i) => i !== index))}
              aria-label="Remove contact"
            >
              <Trash2 />
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

/** Repeating people rows. Posts person_name, person_role, person_email, person_phone. */
export function PeopleCard({
  client,
  description = "Named contacts at the company. The first person is used as the primary contact.",
}: {
  client?: ClientRecord;
  description?: string;
}) {
  const [people, setPeople] = useState<PersonDraft[]>(() => seedPeople(client));
  const update = (index: number, patch: Partial<PersonDraft>) =>
    setPeople((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
        <div className="space-y-1.5">
          <CardTitle className="text-base">People</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setPeople((rows) => [
              ...rows,
              { key: newKey(), name: "", email: "", phone: "", role: rows.length ? "Marketing" : "Owner" },
            ])
          }
        >
          <UserPlus />
          Add person
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {people.map((person, index) => {
          const primary = index === 0;
          return (
            <div
              key={person.key}
              className={cn(
                "rounded-xl border p-4 transition-colors",
                primary ? "border-emerald-500/40 bg-emerald-500/[0.04]" : "bg-muted/20",
              )}
            >
              <div className="mb-4 flex items-center gap-3">
                <span
                  aria-hidden
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                    roleChip(person.role),
                  )}
                >
                  {person.name.trim() ? initials(person.name) : <AtSign className="size-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {person.name.trim() || "New person"}
                  </p>
                  <p className="text-xs text-muted-foreground">{person.role || "Role not set"}</p>
                </div>
                {primary ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    <Star className="size-3" />
                    Primary contact
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground"
                    onClick={() => setPeople((rows) => [rows[index], ...rows.filter((_, i) => i !== index)])}
                  >
                    <ArrowUpToLine />
                    Make primary
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-destructive"
                  disabled={people.length <= 1}
                  onClick={() => setPeople((rows) => rows.filter((_, i) => i !== index))}
                  aria-label={`Remove ${person.name || "person"}`}
                >
                  <Trash2 />
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Full name">
                  <Input
                    name="person_name"
                    required={primary}
                    maxLength={120}
                    value={person.name}
                    placeholder="Jane Doe"
                    onChange={(event) => update(index, { name: event.target.value })}
                  />
                </Field>
                <Field label="Role">
                  <Input
                    name="person_role"
                    list={`person-role-${person.key}`}
                    required={primary}
                    maxLength={80}
                    value={person.role}
                    placeholder="Owner, Billing…"
                    onChange={(event) => update(index, { role: event.target.value })}
                  />
                  <datalist id={`person-role-${person.key}`}>
                    {clientPersonRoles.map((role) => (
                      <option key={role} value={role} />
                    ))}
                  </datalist>
                </Field>
                <Field label="Email">
                  <Input
                    name="person_email"
                    type="email"
                    maxLength={120}
                    value={person.email}
                    placeholder="jane@company.com"
                    onChange={(event) => update(index, { email: event.target.value })}
                    autoComplete="off"
                  />
                </Field>
                <Field label="Phone">
                  <Input
                    name="person_phone"
                    type="tel"
                    maxLength={40}
                    value={person.phone}
                    placeholder="+52 55 1234 5678"
                    onChange={(event) => update(index, { phone: event.target.value })}
                    autoComplete="off"
                  />
                </Field>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {clientPersonRoles.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => update(index, { role })}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-xs transition-colors",
                      person.role === role
                        ? cn("border-transparent font-medium", roleChip(role))
                        : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
