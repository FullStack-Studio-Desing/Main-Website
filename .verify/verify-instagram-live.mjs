#!/usr/bin/env node
/**
 * After republish, confirm an Instagram media id is live on the Graph API.
 * Usage: node .verify/verify-instagram-live.mjs <instagram-media-id>
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const mediaId = (process.argv[2] ?? "").trim();
if (!mediaId) {
  console.error("Usage: node .verify/verify-instagram-live.mjs <instagram-media-id>");
  process.exit(1);
}

const dashRoot =
  process.env.AGENT_DASHBOARD_ROOT || "/Volumes/Comcreate/agentsDashboard";
const electron = join(dashRoot, "node_modules/.bin/electron");
const probePath = join(dashRoot, "out/meta-ig-verify-cli.cjs");

if (!existsSync(probePath)) {
  console.error(`Build first: cd ${dashRoot} && npm run build:meta-ig-verify`);
  process.exit(1);
}

const run = spawnSync(electron, [probePath, mediaId], { encoding: "utf8", cwd: dashRoot });
const text = `${run.stdout ?? ""}${run.stderr ?? ""}`.trim();
console.log(text);
process.exit(run.status === null ? 1 : run.status);