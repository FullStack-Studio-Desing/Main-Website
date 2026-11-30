/** Smoke-test /api/mobile/* with a real client bearer token. Run: npx tsx .verify/mobile/api-smoke.ts [base] */
import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const base = process.argv[2] ?? "http://localhost:3456";
const login = readFileSync(join(homedir(), "Desktop", "FSSD test client login.txt"), "utf8");
const email = login.match(/Email:\s+(\S+)/)![1];
const password = login.match(/Password:\s+(\S+)/)![1];

async function main() {
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const token = data.session!.access_token;
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await fetch(`${base}/api/mobile/${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => null);
    return { status: res.status, json };
  };
  const show = (label: string, r: { status: number; json: unknown }, pick?: (j: any) => unknown) =>
    console.log(label, r.status, JSON.stringify(pick && r.status === 200 ? pick(r.json) : r.json).slice(0, 300));

  const noAuth = await fetch(`${base}/api/mobile/me`);
  console.log("no-auth", noAuth.status);
  show("me", await call("GET", "me"));
  show("overview", await call("GET", "overview"), (j) => ({ amountDue: j.amountDue, attention: j.attention.length, feed: j.feed.length }));
  const projects = await call("GET", "projects");
  show("projects", projects, (j) => j.projects.map((p: any) => p.name));
  const pid = projects.json.projects[0].id;
  show("project", await call("GET", `projects/${pid}`), (j) => ({ tasks: j.tasks.length, updates: j.updates.length, notes: "notes" in j.project }));
  const tickets = await call("GET", "tickets");
  show("tickets", tickets, (j) => j.map((t: any) => t.number));
  show("ticket", await call("GET", `tickets/${tickets.json[0].number}`), (j) => ({ msgs: j.messages.length }));
  show("ticket-form", await call("GET", "ticket-form"), (j) => j.projects.length);
  show("meetings", await call("GET", "meetings"), (j) => ({ status: j.meetings.status, req: j.requests }));
  const pay = await call("GET", "payments");
  show("payments", pay, (j) => ({ inv: j.invoices.length, pay: j.payments.length, mp: Boolean(j.mpPublicKey), url: Object.values(j.payUrls)[0] }));
  show("invoice", await call("GET", `invoices/${pay.json.invoices[0].id}`), (j) => ({ n: j.invoice.number, payUrl: j.payUrl }));
  show("company", await call("GET", "company"), (j) => ({ name: j.client.company_name, people: j.client.people.length, logins: j.logins?.length }));
  if (process.argv.includes("--write")) {
    const created = await call("POST", "tickets", { projectId: pid, title: "App smoke test ticket", description: "Opened from the native app API smoke test." });
    show("create ticket", created);
    show("reply", await call("POST", `tickets/${created.json.number}/reply`, { body: "Reply from the app API." }));
    show("read", await call("POST", `tickets/${created.json.number}/read`));
  }
  if (process.argv.includes("--write2")) {
    const project = (await call("GET", `projects/${pid}`)).json;
    const update = project.updates[0];
    show("feedback", await call("POST", `updates/${update.id}/feedback`, { kind: "comment", body: "Comment from the app API smoke test." }));
    // Ticket attachment: sign, PUT a 1x1 PNG to R2, confirm.
    const ticket = (await call("GET", "tickets")).json[0];
    const reply = await call("POST", `tickets/${ticket.number}/reply`, { body: "Screenshot attached from the app.", hasAttachments: true });
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
    const signed = await call("POST", "tickets/uploads", { ticketId: reply.json.ticketId, files: [{ name: "app-test.png", type: "image/png", size: png.length }] });
    show("sign upload", signed);
    const put = await fetch(signed.json.uploads[0].uploadUrl, { method: "PUT", headers: { "Content-Type": "image/png" }, body: png });
    console.log("r2 put", put.status);
    show("confirm upload", await call("POST", "tickets/uploads/confirm", { ids: [signed.json.uploads[0].id], messageId: reply.json.messageId }));
    const detail = (await call("GET", `tickets/${ticket.number}`)).json;
    const file = detail.messages.flatMap((m: any) => m.attachments ?? []).find((f: any) => f.file_name === "app-test.png");
    const fileUrl = await fetch(`${base}${file.download_url}?json=1`, { headers: { Authorization: `Bearer ${token}` } });
    console.log("file url", fileUrl.status, ((await fileUrl.json()) as any).url?.slice(0, 40));
    // Company contacts: save the same people back.
    const company = (await call("GET", "company")).json;
    show("contacts", await call("POST", "company/contacts", {
      people: company.client.people.map((p: any) => ({ name: p.name, email: p.email ?? "", phone: p.phone ?? "", role: p.role })),
      contacts: company.client.contacts.map((c: any) => ({ kind: c.kind, value: c.value, label: c.label ?? "" })),
    }));
    const meeting = await call("POST", "meetings/requests", {
      title: "App smoke test meeting", description: "", durationMinutes: 30, timeZone: "America/Mexico_City",
      slots: [new Date(Date.now() + 3 * 86400000).toISOString()],
    });
    show("meeting request", meeting);
    const requests = (await call("GET", "meetings")).json.requests.requests;
    const mine = requests.find((r: any) => r.title === "App smoke test meeting" && r.status === "pending");
    show("meeting cancel", await call("POST", `meetings/requests/${mine.id}/cancel`));
    show("remove bad card", await call("POST", "payment-methods/00000000-0000-0000-0000-000000000000/remove"));
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
