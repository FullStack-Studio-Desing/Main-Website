#!/usr/bin/env node
/**
 * Export Instagram post 2 PNG (1080×1350) and verify hero display font.
 * Usage: node .verify/export-instagram-second-post.mjs [baseUrl]
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

async function loadChromium() {
  try {
    const mod = await import("playwright");
    return mod.chromium;
  } catch {
    const candidates = [
      process.env.PLAYWRIGHT_MODULE,
      "/Users/diego/.npm/_npx/f0a362733743bae2/node_modules/playwright",
      "/Users/diego/.npm/_npx/b234c773f454f454/node_modules/playwright",
    ].filter(Boolean);
    for (const base of candidates) {
      try {
        const mod = await import(`file://${base}/index.mjs`);
        return mod.chromium;
      } catch {
        /* try next */
      }
    }
    throw new Error(
      "Playwright not found. Run: npx playwright install chromium",
    );
  }
}

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, "public", "social");
const outFile = path.join(outDir, "instagram-second-post-1080x1350.png");
const baseUrl = process.argv[2] ?? "http://127.0.0.1:3000";
const exportPath = "/export/social/instagram-second-post";
const homePath = "/";

async function readDisplayFont(page, url) {
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts?.ready);
  return page.evaluate(() => {
    const el =
      document.querySelector('[data-font-role="display"]') ??
      document.querySelector("h1.font-display");
    if (!el) return null;
    const style = getComputedStyle(el);
    return {
      fontFamily: style.fontFamily,
      textTransform: style.textTransform,
      letterSpacing: style.letterSpacing,
    };
  });
}

async function main() {
  const chromium = await loadChromium();
  await fs.mkdir(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1080, height: 1350 },
    deviceScaleFactor: 1,
  });

  const [homeFont, exportFont] = await Promise.all([
    (async () => {
      const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      const font = await readDisplayFont(p, `${baseUrl}${homePath}`);
      await p.close();
      return font;
    })(),
    readDisplayFont(page, `${baseUrl}${exportPath}`),
  ]);

  if (!exportFont?.fontFamily) {
    await browser.close();
    throw new Error(`No display headline found at ${exportPath}`);
  }

  const exportRoot = page.locator("#instagram-export-root > div").first();
  await exportRoot.screenshot({ path: outFile, type: "png" });

  const norm = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();
  const homeNorm = homeFont ? norm(homeFont.fontFamily) : "";
  const exportNorm = norm(exportFont.fontFamily);
  const match =
    homeNorm &&
    (exportNorm === homeNorm ||
      (exportNorm.includes("lilita") && homeNorm.includes("lilita")));

  const buf = await fs.readFile(outFile);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const dimensionsOk = width === 1080 && height === 1350;

  const report = {
    outFile: path.relative(root, outFile),
    dimensions: `${width}x${height}`,
    dimensionsOk,
    homeHeroFont: homeFont,
    exportHeadlineFont: exportFont,
    fontsMatch: Boolean(match),
  };

  console.log(JSON.stringify(report, null, 2));

  await browser.close();

  if (!match || !dimensionsOk) {
    console.error("Verification failed.");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});