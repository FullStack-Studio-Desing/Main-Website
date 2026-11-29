# Instagram post 2 — generate prompt (Main Website)

**Canvas:** 1080 × 1350 px (4:5 portrait). Safe zone: 64–80 px margins; keep rings and ladder inside frame.

**Primary export:** Render `GET /export/social/instagram-second-post` via `.verify/export-instagram-second-post.mjs` (live `font-display` / Lilita One).

---

## Concept (vs post 1)

Post 1 is a straight launch card (logo + `BUILT` / `TO SELL.` + subhead). **Post 2** is an editorial **growth stack poster**: concentric **sage rings** on forest (color-mix), ghost **24/7** metric, neon stack glyph, and a **rotation ladder** (`sell. win. lead. last.`) echoing the home hero typewriter — headline locked on **WIN.**

---

## Typography (must match live hero)

| Role | Token | Implementation | Rules |
|------|--------|------------------|--------|
| Headline | `--font-display` | **Lilita One** | UPPERCASE. `letter-spacing: -0.02em`, `line-height: 0.84`. |
| Subhead / UI | `--font-sans` | **Geist** | Sentence case, `font-weight: 500`, `text-white/70`. |
| Micro | `--font-sans` | Geist | Uppercase, `tracking ~0.14em`, sage. |

**Brand lockup (required on canvas):** Neon `LogoMark` + **FullStack Studio** in a subtle frosted pill (`data-export-logo="brand-lockup"`) — mark ~56px, wordmark ~30px semibold.

**Hero copy (post 2):**

- Headline (3 lines): `BUILT` / `TO` / `WIN.` — **~152px** Lilita, `leading 0.84` (clearly larger than post 1’s ~132px card)
- Line 3 neon `#68ef3f`
- Ladder (decorative, right): `sell.` `win.` `lead.` `last.` — only `win.` full neon; others ~22% white
- Subhead: `Websites, ads, and automations — one crew, shipped every month.` + emphasis `One team, one monthly plan.`
- Footer URL: `fullstackstudiodesign.com`

---

## Color & composition

- Base: forest `#122314`
- Rings: `color-mix(in srgb, var(--color-sage) 22–52%, transparent)` strokes, anchored center-right
- Accents: neon `#68ef3f`, mint dot on outer ring, moss radial lower-right
- Ghost type: `24/7` in Lilita at ~10% neon opacity, behind headline

---

## Image-model prompt (fallback only)

```
1080x1350 Instagram portrait, dark forest green #122314, editorial poster not a plain text card. Right side large concentric sage-green rings (thin strokes, color-mix muted sage on dark), small neon and mint dots on ring path. Left and center-bottom huge headline in three lines: BUILT white, TO white, WIN. electric neon #68ef3f — MUST be Lilita One display uppercase tight tracking. Faint giant 24/7 watermark behind headline in translucent neon. Upper right vertical list sell. win. lead. last. in Lilita — win. bright neon others faint gray-green. Upper left prominent brand pill: large neon diamond stack logo ~56px plus FullStack Studio wordmark ~30px semibold in Geist-like sans. Left and center-bottom extra-large headline in three lines: BUILT white, TO white, WIN. electric neon — Lilita One ~152px uppercase tight tracking (bigger than a standard launch card). Subhead in Geist medium ~34px white/70% about websites ads automations one crew monthly plan, last phrase One team one monthly plan in solid white. Bottom sage micro labels Post 02 Growth stack and fullstackstudiodesign.com. No stock photos, no phones, no gradients on headline text.
```

---

## Verification

1. Headline `data-font-role="display"` font family includes **Lilita One** (matches home `h1`); computed size **≥ 140px**.
2. `[data-export-logo="brand-lockup"]` visible (logo + wordmark).
3. PNG exactly **1080 × 1350**.
4. Rings visible; post 2 visually distinct from post 1 asset.