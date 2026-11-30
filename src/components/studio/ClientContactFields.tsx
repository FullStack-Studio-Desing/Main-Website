"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type {
  ClientContact,
  ClientContactKind,
  ClientPerson,
  ClientRecord,
} from "@/lib/portal/types";
import { clientPersonRoles } from "@/lib/portal/validators";
import { Field } from "@/components/studio/ui";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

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
  return (
        <Card>
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
            <div className="space-y-1.5">
              <CardTitle className="text-base">Contact methods</CardTitle>
              <CardDescription>
                {description}
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setContacts((rows) => [
                  ...rows,
                  { key: newKey(), kind: "email", value: "", label: "" },
                ])
              }
            >
              <Plus />
              Add contact
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {contacts.map((contact, index) => (
              <div
                key={contact.key}
                className="grid gap-3 rounded-lg border border-border p-4 sm:grid-cols-[8rem_1fr_1fr_auto]"
              >
                <Field label="Type">
                  <NativeSelect
                    name="contact_kind"
                    value={contact.kind}
                    onChange={(event) => {
                      const kind = event.target.value as ClientContactKind;
                      setContacts((rows) =>
                        rows.map((row, i) => (i === index ? { ...row, kind } : row)),
                      );
                    }}
                  >
                    <option value="email">Email</option>
                    <option value="phone">Phone</option>
                  </NativeSelect>
                </Field>
                <Field label={contact.kind === "email" ? "Email" : "Phone"}>
                  <Input
                    name="contact_value"
                    type={contact.kind === "email" ? "email" : "tel"}
                    maxLength={120}
                    value={contact.value}
                    onChange={(event) => {
                      const value = event.target.value;
                      setContacts((rows) =>
                        rows.map((row, i) => (i === index ? { ...row, value } : row)),
                      );
                    }}
                    autoComplete="off"
                  />
                </Field>
                <Field label="Label" hint="Optional">
                  <Input
                    name="contact_label"
                    maxLength={80}
                    placeholder="General, Office…"
                    value={contact.label}
                    onChange={(event) => {
                      const label = event.target.value;
                      setContacts((rows) =>
                        rows.map((row, i) => (i === index ? { ...row, label } : row)),
                      );
                    }}
                  />
                </Field>
                <div className="flex items-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground"
                    disabled={contacts.length <= 1}
                    onClick={() =>
                      setContacts((rows) => rows.filter((_, i) => i !== index))
                    }
                  >
                    <Trash2 />
                    Remove
                  </Button>
                </div>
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
  return (
        <Card>
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
            <div className="space-y-1.5">
              <CardTitle className="text-base">People</CardTitle>
              <CardDescription>
                {description}
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setPeople((rows) => [
                  ...rows,
                  { key: newKey(), name: "", email: "", phone: "", role: "Owner" },
                ])
              }
            >
              <Plus />
              Add person
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {people.map((person, index) => (
              <div
                key={person.key}
                className="grid gap-3 rounded-lg border border-border p-4 sm:grid-cols-2"
              >
                <Field label="Name">
                  <Input
                    name="person_name"
                    required={index === 0}
                    maxLength={120}
                    value={person.name}
                    onChange={(event) => {
                      const name = event.target.value;
                      setPeople((rows) =>
                        rows.map((row, i) => (i === index ? { ...row, name } : row)),
                      );
                    }}
                  />
                </Field>
                <Field label="Role">
                  <Input
                    name="person_role"
                    list={`person-role-${person.key}`}
                    required={index === 0}
                    maxLength={80}
                    value={person.role}
                    placeholder="Owner, Billing…"
                    onChange={(event) => {
                      const role = event.target.value;
                      setPeople((rows) =>
                        rows.map((row, i) => (i === index ? { ...row, role } : row)),
                      );
                    }}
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
                    onChange={(event) => {
                      const email = event.target.value;
                      setPeople((rows) =>
                        rows.map((row, i) => (i === index ? { ...row, email } : row)),
                      );
                    }}
                    autoComplete="off"
                  />
                </Field>
                <Field label="Phone">
                  <Input
                    name="person_phone"
                    type="tel"
                    maxLength={40}
                    value={person.phone}
                    onChange={(event) => {
                      const phone = event.target.value;
                      setPeople((rows) =>
                        rows.map((row, i) => (i === index ? { ...row, phone } : row)),
                      );
                    }}
                    autoComplete="off"
                  />
                </Field>
                <div className="sm:col-span-2 flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground"
                    disabled={people.length <= 1}
                    onClick={() => setPeople((rows) => rows.filter((_, i) => i !== index))}
                  >
                    <Trash2 />
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
  );
}
