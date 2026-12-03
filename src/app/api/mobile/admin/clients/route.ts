import type { NextRequest } from "next/server";
import { adminGate, fail, isRedirect, json, readBody } from "@/lib/mobile/admin-http";
import { createClientAction } from "@/lib/portal/actions";
import { listClients } from "@/lib/portal/queries";
import { clientFormData } from "./form";

export const dynamic = "force-dynamic";

/**
 * Clients directory (/admin/clients): the list, the same four stat cards, and "Add client".
 *   GET               → { clients, stats, mrr }
 *   POST <client form> → createClientAction; { ok, id } of the new client
 */
export async function GET() {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const result = await listClients();
  if (!result.ok) {
    return fail(result.reason === "schema" ? "Run the portal SQL migration, then try again." : "The client directory could not be loaded.", 500);
  }
  const { clients, stats } = result.data;
  // Same "Monthly recurring" figure as the website: active plans only.
  const mrr = clients.filter((client) => client.status === "active").reduce((sum, client) => sum + client.monthly_amount, 0);
  return json({ clients, stats, mrr });
}

export async function POST(request: NextRequest) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const form = clientFormData(await readBody(request));
  try {
    const result = await createClientAction(null, form);
    if (result?.error) return fail(result.error);
    return json({ ok: true, notice: "Client saved." });
  } catch (error) {
    // createClientAction redirects to /admin/clients/<id>; hand the new id to the app.
    if (isRedirect(error)) {
      const url = String((error as { digest: string }).digest).split(";")[2] ?? "";
      const id = url.match(/\/admin\/clients\/([^/?#]+)/)?.[1];
      return json({ ok: true, notice: "Client saved.", ...(id ? { id } : {}) });
    }
    console.error("[mobile/admin/clients] create failed", error);
    return fail("Something went wrong. Try again.", 500);
  }
}
