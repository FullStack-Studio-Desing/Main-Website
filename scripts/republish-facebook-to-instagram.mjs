#!/usr/bin/env node
/**
 * Main Website (agent dashboard project 50) — mirror today's Facebook Page post on
 * the linked @fullstackstudiodesign Instagram account via Agent Dashboard Meta wiring.
 *
 * Usage:
 *   node scripts/republish-facebook-to-instagram.mjs
 *   node scripts/republish-facebook-to-instagram.mjs --media-id 6
 *   node scripts/republish-facebook-to-instagram.mjs --dry-run
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dashRoot =
  process.env.AGENT_DASHBOARD_ROOT || "/Volumes/Comcreate/agentsDashboard";
const electron = join(dashRoot, "node_modules/.bin/electron");
const cli = join(dashRoot, "out/meta-publish-cli.cjs");

if (!existsSync(cli)) {
  console.error(
    `[republish-facebook-to-instagram] Missing ${cli}\n` +
      `Run from Agent Dashboard: npm run build:meta-publish`,
  );
  process.exit(1);
}

const passthrough = process.argv.slice(2);
const args = [
  cli,
  "--instagram-only",
  "--republish-from-facebook",
  ...passthrough.filter((a) => a !== "--instagram-only" && a !== "--republish-from-facebook"),
];

const run = spawnSync(electron, args, {
  encoding: "utf8",
  cwd: dashRoot,
  env: { ...process.env, PWD: root },
});

const out = `${run.stdout ?? ""}${run.stderr ?? ""}`.trim();
if (out) console.log(out);

process.exit(run.status === null ? 1 : run.status);