import "server-only";
import { str, toFormData } from "@/lib/mobile/admin-http";

/** The ClientForm + ClientContactFields fields, as parallel arrays like the web form posts them. */
export function clientFormData(body: Record<string, unknown>) {
  const rows = (value: unknown) =>
    Array.isArray(value)
      ? value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
      : [];
  const contacts = rows(body.contacts);
  const people = rows(body.people);
  return toFormData({
    company_name: str(body.company_name),
    status: str(body.status),
    plan_id: str(body.plan_id),
    plan_name: str(body.plan_name),
    monthly_amount: str(body.monthly_amount) || String(body.monthly_amount ?? ""),
    started_on: str(body.started_on),
    tax_id_type: str(body.tax_id_type),
    tax_id_number: str(body.tax_id_number),
    billing_notes: str(body.billing_notes),
    contact_kind: contacts.map((row) => str(row.kind)),
    contact_value: contacts.map((row) => str(row.value)),
    contact_label: contacts.map((row) => str(row.label)),
    person_name: people.map((row) => str(row.name)),
    person_role: people.map((row) => str(row.role)),
    person_email: people.map((row) => str(row.email)),
    person_phone: people.map((row) => str(row.phone)),
  });
}
