#!/usr/bin/env node
/**
 * Confirms Agent Dashboard can create an Instagram media container (pre-flight for republish).
 * Requires agentsDashboard out/meta-page-probe-cli.cjs (build there if missing).
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const dashRoot =
  process.env.AGENT_DASHBOARD_ROOT || "/Volumes/Comcreate/agentsDashboard";
const probe = join(dashRoot, "out/meta-page-probe-cli.cjs");
const electron = join(dashRoot, "node_modules/.bin/electron");

if (!existsSync(probe)) {
  console.error(
    `[probe-meta-instagram-auth] Missing ${probe}\n` +
      `Build in Agent Dashboard: esbuild src/main/meta-page-probe-cli.ts → out/meta-page-probe-cli.cjs`,
  );
  process.exit(1);
}

const run = spawnSync(electron, [probe], { encoding: "utf8", cwd: dashRoot });
const raw = `${run.stdout ?? ""}${run.stderr ?? ""}`.trim();
if (!raw) {
  console.error("[probe-meta-instagram-auth] No output from probe CLI");
  process.exit(1);
}

let data;
try {
  data = JSON.parse(raw);
} catch {
  console.error("[probe-meta-instagram-auth] Invalid JSON from probe:\n", raw.slice(0, 500));
  process.exit(1);
}

const pageBacked = data.pageFields?.connected_page_backed_instagram_account?.id ?? null;
const igBusiness = data.pageFields?.instagram_business_account?.id ?? null;
const igId =
  pageBacked ||
  igBusiness ||
  data.pageFields?.connected_instagram_account?.id ||
  null;
const appId = data.debugToken?.data?.app_id ?? null;
const igPublish = Boolean(
  data.debugToken?.data?.scopes?.includes?.("instagram_content_publish"),
);
const containerErr = data.containerError;
const blocked =
  containerErr?.code === 10 ||
  (typeof containerErr?.message === "string" &&
    containerErr.message.includes("#10"));

const igAccountsEdge = data.igAccountsEdge?.data ?? [];
console.log("[probe-meta-instagram-auth]", {
  pageId: data.pageId,
  igUserId: igId,
  linkage: pageBacked
    ? "page-backed"
    : igBusiness
      ? "instagram_business_account"
      : "unknown",
  igAccountsEdgeCount: igAccountsEdge.length,
  igAccountsEdge,
  metaAppId: appId,
  metaAppName: data.debugToken?.data?.application ?? null,
  instagram_content_publish: igPublish,
  containerId: data.containerId ?? null,
  ready:
    Boolean(data.containerId) &&
    !blocked &&
    igAccountsEdge.length > 0 &&
    Boolean(igBusiness),
});

if (igAccountsEdge.length === 0 || !igBusiness) {
  console.error(
    "\nInstagram asset linkage incomplete: page-backed only and/or igAccountsEdge [].\n" +
      "Meta Business → Instagram @fullstackstudiodesign → Assign partners →\n" +
      "  Agents Dashboard - Integration" +
      (appId ? ` (${appId})` : "") +
      " with publish access; reconnect Meta in Agent Dashboard Settings.",
  );
}

if (blocked) {
  console.error(
    "\nGraph #10: Agents Dashboard app is not authorized for this Instagram account.\n" +
      "Meta Business settings → Instagram accounts → @fullstackstudiodesign →\n" +
      "  Connected assets / Assign partners → add app " +
      (appId ? `"Agents Dashboard - Integration" (${appId})` : "Agents Dashboard") +
      ".\n" +
      "Then Agent Dashboard → Settings → Reconnect Meta account, and re-run this probe.",
  );
  process.exit(1);
}

if (!data.containerId) {
  console.error(
    "[probe-meta-instagram-auth] Container create did not return an id:",
    containerErr ?? "unknown",
  );
  process.exit(1);
}

console.log("[probe-meta-instagram-auth] OK — ig-user/media accepts the page token.");
process.exit(0);