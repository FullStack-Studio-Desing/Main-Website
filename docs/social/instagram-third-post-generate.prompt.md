# Instagram post 3 — generate prompt (Main Website)

**Canvas:** 1080 × 1350 px (4:5 portrait). Safe zone: ~48–64 px horizontal; allow headline to bleed for drama (clip via `overflow-hidden`).

**Primary export:** Render `GET /export/social/instagram-third-post` via `.verify/export-instagram-third-post.mjs` (live `font-display` / Lilita One).

---

## Concept (vs posts 1–2)

Post 1 = launch card (`BUILT TO SELL.`). Post 2 = growth stack poster (rings + rotation ladder + **WIN.** at ~152px). **Post 3** is a **dev-launch scream**: one idea only — **oversized Hello world** as the hero visual. Wilder layout (ghost type, dot grid, neon slash, bracket column) but **Lilita + forest/neon/sage** stay on-brand.

---

## Typography (must match live hero)

| Role | Token | Implementation | Rules |
|------|--------|------------------|--------|
| Headline | `--font-display` | **Lilita One** | UPPERCASE on canvas (`Hello` / `world` in markup → CSS uppercase). Tight tracking ~`-0.045em`, `line-height` ~`0.76–0.78`. |
| Subhead / UI | `--font-sans` | **Geist** | Sentence case, `font-weight: 500`, `text-white/68–70`. |
| Micro | `--font-sans` | Geist | Uppercase, `tracking ~0.14em`, sage. |

**Brand lockup (required):** Neon `LogoMark` + **FullStack Studio** — `data-export-logo="brand-lockup"`, mark ~56px, wordmark ~30px semibold.

**Hero copy (post 3):**

- Headline: `Hello` ~**218px** white; `world` ~**246px** neon `#68ef3f` + large period accent — must read as **Hello world** and dominate the frame (larger visual weight than post 2).
- Subhead: Main Website ships loud — forest, neon, display type that **sells the stack.**
- Footer URL: `fullstackstudiodesign.com` · label `Post 03 · Hello stack`

---

## Color & composition

- Base: forest `#122314`
- Accents: neon `#68ef3f`, sage dot grid, moss radials
- Decor (non-text): rotated ghost `hello world` watermark, right bracket stack, diagonal neon slash — no stock photos

---

## Image-model prompt (fallback only)

```
1080x1350 Instagram portrait dark forest #122314 editorial poster dominated by one idea: gigantic Hello world in Lilita One uppercase tight tracking — HELLO huge white ~218px WORLD even bigger electric neon #68ef3f ~246px with bright period. Text bleeds slightly off left for drama. Background subtle sage dot grid rotated faint ghost hello world watermark bracket column neon slash. Upper left brand pill neon diamond logo 56px FullStack Studio 30px semibold Geist-like sans. Subhead Geist 32px white 70% about Main Website ships loud forest neon display type sells the stack emphasis sells the stack white. Bottom sage Post 03 Hello stack and fullstackstudiodesign.com. No phones no stock photos.
```

---

## Verification

1. Headline `data-font-role="display"` font family includes **Lilita One** (matches home `h1`); primary headline line computed size **≥ 200px**.
2. `[data-export-logo="brand-lockup"]` visible.
3. PNG exactly **1080 × 1350**.
4. Visually distinct from post 1 card and post 2 rings poster; **Hello world** is the unmistakable focal point.