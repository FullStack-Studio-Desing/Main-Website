import "server-only";
import fs from "node:fs";
import path from "node:path";

/**
 * Blog posts are Markdown files in content/blog/<slug>.md with a small
 * front matter block. Images live in public/blog/<slug>/. Everything is read
 * at build time, so a new post is just a new file.
 */

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

export type PostMeta = {
  slug: string;
  title: string;
  /** Meta description, 140-160 characters. */
  description: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  updated?: string;
  author: string;
  category: string;
  keywords: string[];
  /** Path under /public, e.g. /blog/<slug>/hero.webp */
  image: string;
  imageAlt: string;
  readingMinutes: number;
};

export type Post = PostMeta & { body: string };

function parseFrontMatter(raw: string): { data: Record<string, string>; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error("Blog post is missing its front matter block.");
  const data: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i === -1) continue;
    const key = line.slice(0, i).trim();
    let value = line.slice(i + 1).trim();
    if (/^".*"$/.test(value)) value = value.slice(1, -1);
    data[key] = value;
  }
  return { data, body: match[2] };
}

function required(data: Record<string, string>, key: string, file: string): string {
  const value = data[key];
  if (!value) throw new Error(`Blog post ${file} is missing "${key}" in its front matter.`);
  return value;
}

function readPost(file: string): Post {
  const raw = fs.readFileSync(path.join(BLOG_DIR, file), "utf8");
  const { data, body } = parseFrontMatter(raw);
  const slug = file.replace(/\.md$/, "");
  const words = body.split(/\s+/).filter(Boolean).length;
  return {
    slug,
    title: required(data, "title", file),
    description: required(data, "description", file),
    date: required(data, "date", file),
    updated: data.updated || undefined,
    author: data.author || "FullStack Studio Design",
    category: data.category || "Growth",
    keywords: (data.keywords ?? "")
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean),
    image: required(data, "image", file),
    imageAlt: required(data, "imageAlt", file),
    readingMinutes: Math.max(1, Math.round(words / 230)),
    body,
  };
}

let cache: Post[] | null = null;

/** Published posts, newest first. Posts dated in the future stay hidden. */
export function getAllPosts(): Post[] {
  if (!cache || process.env.NODE_ENV === "development") {
    const files = fs.existsSync(BLOG_DIR)
      ? fs.readdirSync(BLOG_DIR).filter((f) => f.endsWith(".md"))
      : [];
    cache = files.map(readPost).sort((a, b) => (a.date < b.date ? 1 : -1));
  }
  const today = new Date().toISOString().slice(0, 10);
  return cache.filter((p) => p.date <= today);
}

export function getPost(slug: string): Post | undefined {
  return getAllPosts().find((p) => p.slug === slug);
}

export function formatPostDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/* ------------------------------------------------------------------ */
/* Markdown subset: ## and ### headings, paragraphs, - and 1. lists,   */
/* > quotes, ![alt](src "caption") images, | tables |, and inline      */
/* **bold**, *italic* and [links](url).                                */
/* ------------------------------------------------------------------ */

export type Block =
  | { type: "h2"; text: string; id: string }
  | { type: "h3"; text: string; id: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "img"; src: string; alt: string; caption?: string }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "cta"; text: string };

export function headingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[*_`]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());
}

export function parseMarkdown(body: string): Block[] {
  const lines = body.split(/\r?\n/);
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (!t) {
      i++;
      continue;
    }
    if (t.startsWith("### ")) {
      const text = t.slice(4).trim();
      blocks.push({ type: "h3", text, id: headingId(text) });
      i++;
      continue;
    }
    if (t.startsWith("## ")) {
      const text = t.slice(3).trim();
      blocks.push({ type: "h2", text, id: headingId(text) });
      i++;
      continue;
    }
    const img = t.match(/^!\[([^\]]*)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)$/);
    if (img) {
      blocks.push({ type: "img", alt: img[1], src: img[2], caption: img[3] });
      i++;
      continue;
    }
    if (t.startsWith(":::cta")) {
      const text: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== ":::") text.push(lines[i++].trim());
      i++;
      blocks.push({ type: "cta", text: text.join(" ").trim() });
      continue;
    }
    if (t.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const row = lines[i].trim();
        if (!/^\|?\s*:?-{2,}/.test(row)) rows.push(cells(row));
        i++;
      }
      const [head, ...rest] = rows;
      blocks.push({ type: "table", head: head ?? [], rows: rest });
      continue;
    }
    if (/^[-*] /.test(t)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*] /.test(lines[i].trim())) items.push(lines[i++].trim().slice(2));
      blocks.push({ type: "ul", items });
      continue;
    }
    if (/^\d+\. /.test(t)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\. /.test(lines[i].trim()))
        items.push(lines[i++].trim().replace(/^\d+\. /, ""));
      blocks.push({ type: "ol", items });
      continue;
    }
    if (t.startsWith("> ")) {
      const text: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">"))
        text.push(lines[i++].trim().replace(/^>\s?/, ""));
      blocks.push({ type: "quote", text: text.join(" ") });
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{2,3} |[-*] |\d+\. |> |\||!\[|:::)/.test(lines[i].trim())
    ) {
      para.push(lines[i++].trim());
    }
    blocks.push({ type: "p", text: para.join(" ") });
  }
  return blocks;
}

/** Strip inline Markdown, for JSON-LD and plain-text uses. */
export function plainText(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1");
}

/**
 * Question/answer pairs from the post's "Frequently asked questions"
 * section: each ### heading is a question and the text under it the answer.
 */
export function faqFromBlocks(blocks: Block[]): { q: string; a: string }[] {
  const start = blocks.findIndex(
    (b) => b.type === "h2" && /frequently asked questions|faq/i.test(b.text),
  );
  if (start === -1) return [];
  const out: { q: string; a: string }[] = [];
  for (let i = start + 1; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type === "h2") break;
    if (b.type === "h3") out.push({ q: plainText(b.text), a: "" });
    else if (out.length && (b.type === "p" || b.type === "ul" || b.type === "ol")) {
      const text = b.type === "p" ? b.text : b.items.join(" ");
      const last = out[out.length - 1];
      last.a = `${last.a} ${plainText(text)}`.trim();
    }
  }
  return out.filter((f) => f.a);
}
