#!/usr/bin/env node
/**
 * Renders on-brand 1600x900 blog graphics (hero cards, bar charts, step
 * flows) from a JSON spec to WebP, using Playwright and sharp.
 *
 *   node scripts/blog-images/render.mjs content/blog/images/<slug>.json
 *
 * Spec: { "slug": "...", "images": [{ "file": "hero.webp", "kind": "hero" | "bars" | "steps", ... }] }
 * Output: public/blog/<slug>/<file>
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const sharp = require("sharp");

const C = {
  forest: "#122314",
  ink: "#273f2b",
  moss: "#3e5b43",
  neon: "#68ef3f",
  leaf: "#26a200",
  mint: "#e7f9dd",
  paper: "#f2f5eb",
  body: "#30322a",
  soft: "#7e8371",
  rule: "#d9deca",
};

const esc = (s = "") =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** `*word*` in titles renders in neon/leaf as the brand emphasis. */
const emph = (s, color) => esc(s).replace(/\*([^*]+)\*/g, `<span style="color:${color}">$1</span>`);

const base = (bg, inner) => `<!doctype html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Lilita+One&family=Geist:wght@400;500;600;700&display=block" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1600px;height:900px;overflow:hidden}
body{background:${bg};font-family:Geist,Inter,Arial,sans-serif;color:${C.body};position:relative}
.grid{position:absolute;inset:0;background-image:linear-gradient(currentColor 1px,transparent 1px),linear-gradient(90deg,currentColor 1px,transparent 1px);background-size:64px 64px;opacity:.06}
.display{font-family:'Lilita One',Arial,sans-serif;letter-spacing:-.01em}
.brand{position:absolute;left:96px;bottom:64px;display:flex;align-items:center;gap:14px;font-weight:700;font-size:26px}
.dot{width:18px;height:18px;border-radius:50%;background:${C.neon}}
.kicker{font-size:24px;font-weight:600;letter-spacing:.14em;text-transform:uppercase}
</style></head><body>${inner}</body></html>`;

function hero(spec) {
  const chips = (spec.chips ?? [])
    .map(
      (c) => `<div style="background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16);border-radius:24px;padding:32px 36px;min-width:280px">
      <div class="display" style="font-size:66px;color:${C.neon};line-height:1">${esc(c.value)}</div>
      <div style="margin-top:10px;font-size:22px;color:rgba(255,255,255,.75)">${esc(c.label)}</div></div>`,
    )
    .join("");
  return base(
    C.forest,
    `<div class="grid" style="color:#fff;opacity:.05"></div>
    <div style="position:absolute;right:-160px;top:-160px;width:620px;height:620px;border-radius:50%;background:radial-gradient(circle,${C.neon}55,transparent 65%)"></div>
    <div style="position:absolute;left:96px;top:50%;transform:translateY(-58%);right:96px">
      <div class="kicker" style="color:${C.neon}">${esc(spec.kicker)}</div>
      <h1 class="display" style="margin-top:26px;font-size:${spec.titleSize ?? 96}px;line-height:.98;color:#fff;max-width:1300px">${emph(spec.title, C.neon)}</h1>
      <div style="display:flex;gap:24px;margin-top:56px">${chips}</div>
    </div>
    <div class="brand" style="color:#fff"><span class="dot"></span>FullStack Studio Design</div>`,
  );
}

function bars(spec) {
  const max = Math.max(...spec.rows.flatMap((r) => r.bars.map((b) => b.value)));
  const legend = (spec.legend ?? [])
    .map(
      (l, i) =>
        `<span style="display:inline-flex;align-items:center;gap:10px;margin-right:28px"><span style="width:20px;height:20px;border-radius:6px;background:${i ? C.neon : C.ink}"></span>${esc(l)}</span>`,
    )
    .join("");
  const rows = spec.rows
    .map(
      (r) => `<div style="display:grid;grid-template-columns:360px 1fr;align-items:center;gap:28px">
      <div style="font-size:26px;font-weight:600;color:${C.ink};line-height:1.15">${esc(r.label)}</div>
      <div style="display:flex;flex-direction:column;gap:10px">${r.bars
        .map(
          (b, i) => `<div style="display:flex;align-items:center;gap:16px">
          <div style="height:${r.bars.length > 1 ? 38 : 54}px;width:${Math.max(2, (b.value / max) * 860)}px;border-radius:10px;background:${i ? C.neon : C.ink}"></div>
          <div style="font-size:26px;font-weight:700;color:${C.ink};white-space:nowrap">${esc(b.text ?? b.value)}</div></div>`,
        )
        .join("")}</div></div>`,
    )
    .join("");
  return base(
    C.paper,
    `<div class="grid" style="color:${C.ink}"></div>
    <div style="position:absolute;left:96px;top:72px;right:96px">
      <div class="kicker" style="color:${C.leaf}">${esc(spec.kicker)}</div>
      <h2 class="display" style="margin-top:14px;font-size:62px;line-height:1;color:${C.ink}">${emph(spec.title, C.leaf)}</h2>
      ${legend ? `<div style="margin-top:22px;font-size:22px;font-weight:500;color:${C.body}">${legend}</div>` : ""}
      <div style="margin-top:${legend ? 34 : 48}px;display:flex;flex-direction:column;gap:${spec.gap ?? 30}px">${rows}</div>
    </div>
    <div class="brand" style="color:${C.ink};font-size:22px"><span class="dot"></span>FullStack Studio Design</div>
    ${spec.source ? `<div style="position:absolute;right:96px;bottom:68px;font-size:20px;color:${C.soft}">${esc(spec.source)}</div>` : ""}`,
  );
}

function steps(spec) {
  const items = spec.steps
    .map(
      (s, i) => `${i ? `<div style="font-size:54px;color:${C.leaf};font-weight:700;align-self:center">→</div>` : ""}
      <div style="flex:1;background:${i === spec.steps.length - 1 ? C.forest : "#fff"};border:1px solid ${C.rule};border-radius:28px;padding:36px 30px;min-height:400px;display:flex;flex-direction:column;justify-content:space-between">
        <div style="font-size:22px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:${i === spec.steps.length - 1 ? C.neon : C.leaf}">${esc(s.label)}</div>
        <div class="display" style="font-size:${s.size ?? 70}px;line-height:1;color:${i === spec.steps.length - 1 ? "#fff" : C.ink}">${esc(s.value)}</div>
        <div style="font-size:23px;line-height:1.4;color:${i === spec.steps.length - 1 ? "rgba(255,255,255,.75)" : C.body}">${esc(s.note ?? "")}</div>
      </div>`,
    )
    .join("");
  return base(
    C.paper,
    `<div class="grid" style="color:${C.ink}"></div>
    <div style="position:absolute;left:96px;top:72px;right:96px">
      <div class="kicker" style="color:${C.leaf}">${esc(spec.kicker)}</div>
      <h2 class="display" style="margin-top:14px;font-size:62px;line-height:1;color:${C.ink}">${emph(spec.title, C.leaf)}</h2>
      <div style="margin-top:80px;display:flex;gap:18px">${items}</div>
    </div>
    <div class="brand" style="color:${C.ink};font-size:22px"><span class="dot"></span>FullStack Studio Design</div>
    ${spec.source ? `<div style="position:absolute;right:96px;bottom:68px;font-size:20px;color:${C.soft}">${esc(spec.source)}</div>` : ""}`,
  );
}

const kinds = { hero, bars, steps };

const specPath = process.argv[2];
if (!specPath) {
  console.error("Usage: node scripts/blog-images/render.mjs <spec.json>");
  process.exit(1);
}
const spec = JSON.parse(fs.readFileSync(specPath, "utf8"));
const outDir = path.join(process.cwd(), "public", "blog", spec.slug);
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
for (const img of spec.images) {
  const html = kinds[img.kind]?.(img);
  if (!html) throw new Error(`Unknown image kind: ${img.kind}`);
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ type: "png" });
  const out = path.join(outDir, img.file);
  await sharp(png).webp({ quality: 86 }).toFile(out);
  console.log("wrote", path.relative(process.cwd(), out));
}
await browser.close();
