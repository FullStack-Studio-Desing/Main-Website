import { NextRequest, NextResponse } from "next/server";
import { hasServiceRole } from "@/lib/supabase/admin";
import { runDueRecurringInvoices } from "@/server/billing/recurring";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Daily: create (and email or charge) every recurring invoice whose day has come. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  // Without a secret the route is open, which is only acceptable outside production.
  if (!secret && process.env.VERCEL_ENV === "production") {
    return NextResponse.json({ error: "CRON_SECRET is not set." }, { status: 401 });
  }
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!hasServiceRole()) return NextResponse.json({ error: "Service role not configured." }, { status: 503 });
  try {
    return NextResponse.json(await runDueRecurringInvoices());
  } catch (error) {
    console.error("[cron/recurring-invoices] failed", error);
    return NextResponse.json({ error: "Recurring invoices failed." }, { status: 500 });
  }
}
