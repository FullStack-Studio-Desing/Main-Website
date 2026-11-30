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
}
main().catch((e) => { console.error(e); process.exit(1); });
