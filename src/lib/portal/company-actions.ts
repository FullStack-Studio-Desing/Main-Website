"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";
import { isSchemaError } from "@/lib/portal/errors";
import { requireClient } from "@/lib/portal/session";
import type { ActionState } from "@/lib/portal/types";
import { parseClientContacts, parseClientPeople } from "@/lib/portal/validators";

const MAX_CONTACTS = 12;
const MAX_PEOPLE = 20;

/**
 * Client self-service for contact methods and people. The company id always
 * comes from the session. Plan, tax ID, status, and the billing email stay
 * studio-controlled, so only contacts, people, and the primary name/phone change.
 */
export async function updateCompanyContacts(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireClient();
  if (session.kind !== "ready" || !session.profile.client_id) {
    return { error: "This login is not linked to a company yet." };
  }
  if (!hasServiceRole()) {
    return { error: "Profile editing is not available yet. Open a support ticket instead." };
  }
  const clientId = session.profile.client_id;

  const contacts = parseClientContacts(formData);
  if ("error" in contacts) return { error: contacts.error };
  const people = parseClientPeople(formData);
  if ("error" in people) return { error: people.error };
  if (people.value.length === 0) return { error: "Add at least one person." };
  if (contacts.value.length > MAX_CONTACTS) return { error: `Keep it to ${MAX_CONTACTS} contact methods.` };
  if (people.value.length > MAX_PEOPLE) return { error: `Keep it to ${MAX_PEOPLE} people.` };

  const primary = people.value[0];
  const primaryPhone =
    primary.phone || contacts.value.find((contact) => contact.kind === "phone")?.value || null;

  const db = createAdminClient();
  const fail = (error: { code?: string; message?: string }, fallback: string): ActionState => {
    console.error("[portal] company contacts", error.message);
    if (isSchemaError(error)) return { error: "Contacts are not available yet. Open a support ticket instead." };
    return { error: fallback };
  };

  const wipeContacts = await db.from("client_contacts").delete().eq("client_id", clientId);
  if (wipeContacts.error) return fail(wipeContacts.error, "Your contacts could not be saved.");
  const wipePeople = await db.from("client_people").delete().eq("client_id", clientId);
  if (wipePeople.error) return fail(wipePeople.error, "Your people could not be saved.");

  if (contacts.value.length) {
    const inserted = await db
      .from("client_contacts")
      .insert(contacts.value.map((contact) => ({ ...contact, client_id: clientId })));
    if (inserted.error) return fail(inserted.error, "Your contacts could not be saved.");
  }
  const insertedPeople = await db
    .from("client_people")
    .insert(people.value.map((person) => ({ ...person, client_id: clientId })));
  if (insertedPeople.error) return fail(insertedPeople.error, "Your people could not be saved.");

  const updated = await db
    .from("clients")
    .update({ contact_name: primary.name, phone: primaryPhone })
    .eq("id", clientId);
  if (updated.error) return fail(updated.error, "Your primary contact could not be saved.");

  revalidatePath("/portal/company");
  revalidatePath(`/admin/clients/${clientId}`);
  redirect("/portal/company?saved=1");
}
