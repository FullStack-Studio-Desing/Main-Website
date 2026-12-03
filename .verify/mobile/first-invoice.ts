/** Prints the first open invoice id for the test client (for app screenshots). */
import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());
import { createClient } from "@supabase/supabase-js";
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
db.from("invoices").select("id, number").eq("number", process.argv[2] ?? "TEST-1004").maybeSingle().then(({ data }) => console.log(data?.id));
