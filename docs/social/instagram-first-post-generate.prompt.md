# Instagram first post — generate prompt (Main Website)

**Canvas:** 1080 × 1350 px (4:5 portrait). Safe zone: keep logo and headline inside 80 px margins.

**Primary export:** Render `GET /export/social/instagram-first-post` (Next export page, no site chrome) via `.verify/export-instagram-first-post.mjs` so headline type uses live `font-display` / Lilita One, not AI guesswork.

---

## Typography (must match live hero)

| Role | Token | Live implementation | Rules |
|------|--------|---------------------|--------|
| Headline | `--font-display` | Google **Lilita One** (Ozik substitute; `src/app/layout.tsx`) | **UPPERCASE only.** `letter-spacing: -0.02em`, `line-height: 0.84`. Never Inter, Geist, Impact, or “rounded poster” faces for the headline. |
| Subhead / UI | `--font-sans` | Google **Geist** (Aeonik substitute) | Sentence case. `font-weight: 500`, `color: rgba(255,255,255,0.7)` on forest. |
| Micro label | `--font-sans` | Geist | `text-transform: uppercase`, `letter-spacing: 0.12em`, `font-size: 11–12px`, sage muted. |

**Hero copy (post 1):**

- Line 1 (white): `BUILT`
- Line 2 (neon `#68ef3f`): `TO SELL.`
- Subhead: `We design, build, and run the websites, ads, and automations that bring you customers.`
- Emphasis tail (white): `One team, one monthly plan.`
- Footer URL: `fullstackstudiodesign.com`

---

## Color & atmosphere

- Background: forest `#122314` with soft radial highlight (moss `rgba(62,91,67,0.55)` top-center, neon glow `rgba(104,239,63,0.22)` upper-right).
- Accent: neon `#68ef3f` on the second headline line only (not full-bleed neon wash).
- Logo mark: stacked diamonds in neon; wordmark “FullStack Studio” in white Geist semibold.

---

## Image-model prompt (fallback only)

Use only if HTML export is unavailable. Paste verbatim and specify **embedded Lilita One letterforms** in the art direction (models still drift—re-export from HTML for approval).

```
1080x1350 Instagram portrait, dark forest green #122314 editorial layout, subtle moss radial light from top, faint neon green ambient glow top-right. Upper-left small neon geometric diamond logo and "FullStack Studio" in clean geometric sans (Geist-like). Dominant headline in two lines: "BUILT" in huge white uppercase, "TO SELL." in huge electric neon green #68ef3f uppercase — headline MUST use Lilita One: rounded heavy display, tight tracking, not bubble cartoon, not Impact, not Geist. Subhead below in medium white/70% gray sans (Geist-like) two sentences about websites ads automations and customers, last phrase "One team, one monthly plan." in solid white. Bottom URL fullstackstudiodesign.com in small uppercase tracked sage label. Premium agency aesthetic, no stock photos, no device mockups, no gradients on text.
```

---

## Verification checklist

1. Headline computed font family includes **Lilita One** (same as home `h1.font-display`).
2. Subhead uses **Geist** (same as `font-sans` body).
3. PNG dimensions exactly 1080 × 1350.
4. Neon on line 2 only; forest base `#122314`.