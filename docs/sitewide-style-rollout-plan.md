# Sitewide Style Rollout Plan

**Goal:** bring every public page up to the homepage's level of graphics, motion, logos, iconography, color chapters and typography, using the homepage as the single reference.

**Author:** BMad Master, for Diego · **Date:** 2026-12-07 · **Status:** Draft for approval

---

## 0. Scope

The site has three kinds of pages. They should not all get the same treatment.

| Tier | Routes | Treatment |
|---|---|---|
| **A. Marketing** | `/`, `/services`, `/services/[slug]` (7 pages), `/contact`, `/privacy-policy`, `/terms-and-conditions`, marketing 404 | **Full homepage treatment**: mascots, logos, looping widgets, chapters, motion |
| **B. Public utility** | `/login`, `/forgot-password`, `/reset-password`, `/pay/[token]`, `/checkout` | **Brand treatment, calm motion**: brand panel with mascots and logos; forms and payment stay still and plain |
| **C. App** | `/portal/**` (17 screens), `/admin/**` (17 screens) | **Out of scope** except optional mascot empty states (Phase 6). These are working tools; motion-heavy UI slows people down |

> **Decision needed (D1):** confirm Tier C stays out of scope.

---

## 1. The reference: what "homepage style" is, exactly

Every page in Tiers A and B gets built from this vocabulary. Values are taken from the current code.

### 1.1 Color chapters

| Chapter | Token | Hex | Used for |
|---|---|---|---|
| White | `bg-white` | `#FFFFFF` | Hero, platform spotlights, pricing, FAQ |
| Paper | `bg-paper` | `#F2F5EB` | Process, testimonials (light chapter) |
| Forest | `bg-forest` | `#122314` | Free audit, weekly report, closing (dark chapter) |
| Neon | `bg-neon` / `text-neon` | `#68EF3F` | Actions, headline emphasis, badges. **Never** as a large background |

**Rhythm rule (from the latest homepage change):** a white content section is never followed by another white content section without a colored chapter in between. Exceptions are tail sections (pricing, proof, FAQ) separated by a `border-t border-rule`.

**Platform accent colors** (only in that platform's own section):

| Platform | Accent |
|---|---|
| Google | `#4285F4` |
| Meta | `#0866FF` |
| Web (custom websites) | `#2E7D32` |
| HubSpot | `#FF7A59` |

**Score colors** (from Google's Lighthouse ratings, used only in report widgets):

| Range | Color |
|---|---|
| 90 and up (good) | `#16A34A` |
| 50–89 (needs work) | `#F59E0B` |
| Under 50 (poor) | `#EF4444` |

### 1.2 Typography

| Role | Font | Size (mobile → desktop) | Treatment |
|---|---|---|---|
| Hero headline | Lilita One (`font-display`) | `6.45vw` → `5.85rem`; phone stack `11.3vw` | Uppercase, `leading-[0.88]`, `tracking-[-0.03em]`; last word neon/leaf |
| Banner headline | Lilita One | `15vw` → `min(92px, 6.5vw)` | Uppercase, last word neon |
| Section headline | Lilita One | `48px` → `84px` | Uppercase, `leading-[0.9]`, emphasis in accent |
| Card title | Lilita One | `22px` → `44px` | Uppercase |
| Intro | Geist | `20px` → `24px` | `leading-snug`, `text-body` / `text-white/80` |
| Eyebrow | Geist | `12–14px` | Uppercase, `tracking-[0.14em]`, muted color, logo chip beside it |
| List item | Geist semibold | `20–22px` | Check badge in accent color |

**Rule:** one sentence of intro per section, never a paragraph. Lists hold at most 4 items and show names only. That last homepage edit ("nobody's gonna read it") is the standard.

### 1.3 Graphics inventory

1. **Crew mascots** (3D, white background, glasses, branded hoodie): fox (Google), owl (Meta), otter (web/code), red panda (HubSpot). Full-body stills in `public/images/crew/`, group video in `public/videos/hero-crew.mp4`.
2. **Brand logos:** `TechMarquee` (9 platforms), platform logo chips, Ahrefs and Semrush (white versions).
3. **Stickers:** `StickerPill`, `StickerBurst`, `StickerOrbit`, `StickerQuote`, `StickerStack`, `StickerAvatar` (`components/graphics/BrandStickers.tsx`).
4. **Product widgets:** the browser-style audit report (score ring, traffic chart, category rings, keyword pills, delta chips).
5. **Textures:** 56px faint grid with a radial mask, neon blur glow behind featured cards, radial gradients on forest chapters, `.grain` utility.
6. **Icons:** Phosphor (`@phosphor-icons/react`), duotone or bold, inside round chips (`h-11 w-11 rounded-full ring-1 ring-rule`).

### 1.4 Motion inventory

| Pattern | Where | Spec |
|---|---|---|
| Entrance fade-up | Every section | `opacity 0→1, y 18–24→0`, `0.7s`, ease `[0.16, 1, 0.3, 1]`, stagger `0.05s`; `whileInView` once, `amount 0.25` |
| Hero video | Hero | Plays 0→2.05s, holds; mouse move over hero plays on and wraps at the end; stops 250ms after the mouse stops |
| Typewriter | Hero headline | Type 42ms per character, delete 28ms, hold 2s |
| Marquee | Hero (phone and portrait tablet) | 28s linear loop, white edge fades |
| Looping compare | Free audit | Before 3.5s ↔ After 5s, count-up 1.8s ease-out-cubic, scan line, delta chips fade in after 1.2s, pauses off screen, a click stops the loop |
| Side slide-in | Platform spotlights | Image `x ±32 → 0` with the fade |
| Sticker pop | `StickerPill` | Scale `0.88 → 1`, `0.55s` |
| Hover | Rows and cards | 3px neon left rule `scale-y 0→1` (500ms); arrows nudge `translate 0.5`; icon chip `scale 1.03–1.04` |
| Accordion | FAQ | Height and opacity, `0.22s` |

All of these respect `useReducedMotion()`, which turns every one of them off. That rule doesn't change.

### 1.5 Layout patterns

- **100dvh chapters:** the hero and the banner (audit). Content is centered, and the "space below the copy" comes from the real mascot height, not fixed `vh` (see the `Hero.tsx` landscape formula).
- **Alternating spotlight:** image 180% of its column on desktop, bleeding into the gutter; text column `relative z-10`; image side flips every row.
- **Containers:** `max-w-[1280px]` for spotlights, `1360px` for banners, `1536px` for lists; gutters `px-6 sm:px-10`.
- **Phone buttons:** two CTAs in a `grid grid-cols-2`, or stacked full width when the labels are long.
- **Breakpoints that matter:** two-column banners only from `xl` (1280px); portrait tablets use the phone stack (`sm:portrait` / `lg:portrait` variants).

---

## 2. Audit: where the rest of the site falls short

| Page | Today | Gap vs. reference |
|---|---|---|
| `/services` | Dark forest hero with a stack graphic; "Build / Grow / Automate" numbered rows; long service list with paragraphs; dark CTA | No mascots, no brand logos, no looping widget; pill says **"Five capabilities"** but there are **7**; text heavy; dark hero clashes with the new white home hero |
| `/services/[slug]` ×7 | Dark hero with a 3D widget PNG; italic essay paragraph; 4–6 outcome columns; process; 6 includes; FAQ; other services; dark CTA | Older visual language (3D widgets, not crew); 7 sections of mostly text; no proof widget; no logos of the tools used; header stays dark |
| `/contact` | Forest split: pitch + form | No mascot, no logos, no motion beyond defaults; no reassurance graphics |
| `/privacy-policy`, `/terms-and-conditions` | Plain white text column | No hero band, no navigation aids, no brand presence |
| Marketing 404 | Paper, plain headline | No mascot, no personality |
| `/login`, `/forgot-password`, `/reset-password` | `AuthShell`: neutral shadcn, Lucide icons, gray brand panel | Different icon set (Lucide), neutral palette, no crew, no logos |
| `/pay/[token]`, `/checkout` | Neutral shadcn cards | No brand presence at all (fine for trust, but bare) |
| `Header` on non-home pages | Forced forest background | Will clash once inner pages get white heroes; needs a per-route "light hero" flag |
| Code | `ease` and `enter`/`reveal`/`inView` helpers copied into 10+ files | Inconsistent timings (0.5–0.75s, y 12–28); hard to change globally |

---

## 3. Phase 0: Foundations

**Do this first. Every later phase depends on it.**

### 3.1 Motion module: `src/lib/motion.ts`

```ts
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const DUR = { fast: 0.22, base: 0.55, slow: 0.7, count: 1.8 } as const;
export const STAGGER = 0.05;
/** Spread into a motion element. Returns {} under reduced motion. */
export function reveal(reduce: boolean | null, delay = 0, opts?: { x?: number; y?: number; amount?: number }) {}
/** Same as reveal but on mount (heroes), not on scroll. */
export function enter(reduce: boolean | null, delay = 0) {}
```

- Replace the local `ease`, `enter`, `reveal` and `inView` copies in `Hero`, `FreeAudit`, `Platforms`, `ServicesIndex`, `ServiceDetail`, `Closing`, `Process`, `WeeklyReport`, `Proof`, `Pricing` and `Audience`.
- **Acceptance:** `grep -rn "0.16, 1, 0.3, 1" src/components` returns only `src/lib/motion.ts`.

### 3.2 Layout primitives: `src/components/brand/`

| Component | Props | Purpose |
|---|---|---|
| `Chapter` | `tone: "white" \| "paper" \| "forest"`, `full?: boolean` (100dvh), `grid?: boolean`, `glow?: "left" \| "right" \| "center"`, `id` | Section shell with padding, container, optional grid texture and glow |
| `Eyebrow` | `logo?`, `icon?`, `children` | Logo chip plus uppercase label (from the Platforms pattern) |
| `DisplayHeading` | `as`, `size: "hero" \| "banner" \| "section" \| "card"`, `emphasis`, `accent?` | Lilita headline with emphasis tail; sizes from §1.2 |
| `CheckList` | `items`, `accent`, `columns` | Big check-badge list (max 4) |
| `CtaPair` | `primary`, `secondary?`, `note?` | Button pair with phone grid, optional note ("No cost. No obligation.") |
| `GridTexture` | none | The 56px masked grid |
| `GlowBlob` | `position`, `color` | Neon blur behind featured objects |

### 3.3 Graphics primitives: `src/components/graphics/`

| Component | Purpose | Motion |
|---|---|---|
| `CrewMascot` | `character`, `pose`, `size`, `bleed` | Fade and slide in; optional idle float (`y ±6px`, 6s, ease-in-out, paused off screen); hover tilt `rotate ±2°` (mouse only) |
| `CrewLineup` | Several mascots in a row with overlap, plus responsive cropping (like the hero's 285vw phone crop) | Staggered rise (`y 40→0`, stagger 0.08) |
| `BrandLogoRow` | `label`, `logos[]` with per-logo `displayHeight` | Fade in; optional greyscale→color on hover |
| `CountUp` | Number that counts to a value (extracted from `FreeAudit.useCountTo`) | 1.8s ease-out-cubic |
| `ScoreRing` | Extracted from `FreeAudit` | Driven by `CountUp` |
| `LoopingCompare` | **Generic** before/after card: `metrics[]`, `rings[]`, `chart?`, `rows[]`, `labels`, `footnote`. `FreeAudit` becomes one instance | Exactly the free-audit loop (§1.4) |
| `DeltaChip` | Green "+N" chip | Fades in after 1.2s |

**Acceptance for Phase 0:**
- The homepage looks pixel-identical before and after the refactor. Compare screenshots at 390, 820×1180, 1180×720 and 1440×900.
- `tsc` and `eslint` are clean.

### 3.4 Tokens: `tailwind.config.ts`

- Add colors:

  ```
  brand.google #4285F4
  brand.meta #0866FF
  brand.web #2E7D32
  brand.hubspot #FF7A59
  status.good #16A34A
  status.warn #F59E0B
  status.bad #EF4444
  ```

  Swap the hard-coded hex values in `Platforms` and `FreeAudit` for these tokens.
- Add the keyframe `float` (`translateY 0 → -6px → 0`, 6s) and the utility `animate-float`. Add it to the reduced-motion kill list in `globals.css`.

### 3.5 Header: light-hero routes

- Replace `pathname === "/"` with a `LIGHT_HERO_ROUTES` matcher (`/`, `/services`, `/services/*`, `/contact`, legal pages).
- Generalize `pastHero()` so any light-hero page switches to the solid header after its hero.

---

## 4. Phase 1: Assets

**This phase can run in parallel with Phase 0. Diego produces the images; code doesn't block on it.**

### 4.1 Mascot roster

Each service needs a character. Four exist; three are needed, plus extra poses.

| Service / use | Character | Hoodie mark | Status |
|---|---|---|---|
| Marketing (Google) | Fox | Google G | ✅ have |
| Marketing (Meta) | Owl | Meta ∞ | ✅ have |
| Websites | Otter | `</>` | ✅ have |
| Sales growth / HubSpot | Red panda | HubSpot | ✅ have |
| App development | *new*, e.g. a raccoon | Phone or Apple/Android glyph | ❌ needed |
| AI automation | *new*, e.g. a beaver | Lightning or gear | ❌ needed |
| AI employees | *new*, e.g. a robot-styled koala | Sparkle | ❌ needed |
| Custom CRM | Red panda (reuse) **or** *new*, e.g. a badger | Database glyph | ⚠️ decide (**D2**) |

**Generation spec, so new characters match the crew exactly:**
- 1024×1024, pure white `#FFFFFF` background, full body.
- Same 3D style and lighting as the existing four: thick black square glasses, hoodie with one centered white or color mark, dark navy shorts, sneakers in the hoodie color.
- Front-facing, hands in pocket.
- **Extra poses** for the whole crew:
  - **Waving:** for contact.
  - **Pointing right:** for CTAs.
  - **Holding a laptop:** for login.
  - **Reading a document:** for legal.
  - **Confused shrug:** for the 404 page.

**Processing:** use the same pipeline as this session. Save as JPG at q84 in `public/images/crew/<character>-<pose>.jpg`, and verify the corner pixel is pure white. Upload to R2 later and switch to `mediaUrl()`.

### 4.2 Logos

| Logo set | Use | Source |
|---|---|---|
| Google Ads, Meta, HubSpot, Shopify, WordPress, Stripe, Klaviyo, GoHighLevel | Already in `public/images/brands` | ✅ |
| Ahrefs, Semrush (white) | Audit | ✅ |
| Apple App Store, Google Play | App development page | Official badge artwork |
| Next.js / Vercel, Cloudflare | Websites page "built on" row | Simple Icons |
| OpenAI / Anthropic / Zapier / Make / n8n | AI pages, **only the tools actually used** (**D3**) | Simple Icons / Wikimedia |
| Visa, Mastercard, Amex, Mercado Pago | Pay and checkout trust row | Official marks |

**Rule:** only show a logo for a tool or partner the studio really uses. "Audited with" and "Built on" make factual claims.

### 4.3 Video (optional, Phase 5)

- **One short clip per new mascot** (2–4s idle loop, same format as `hero-crew.mp4`), so service heroes can reuse the play-then-hold plus mouse-scrub behavior.
- **Fallback:** the still image with `animate-float`.

---

## 5. Phase 2: `/services` (index)

**New section order:**

| # | Section | Chapter | Graphics | Motion |
|---|---|---|---|---|
| 1 | **Hero.** Headline: "Seven teams. **One crew.**" Uppercase display; the emphasis tail in neon on white, using `text-leaf` (the hero's color) | White, 100dvh | `CrewLineup` of all 7 mascots, bottom-anchored like the home hero; phone crop shows the 2–3 middle mascots | Lineup rises with stagger; hovering a mascot lifts it 8px and shows its service name in a pill |
| 2 | **Capability grid.** 7 cards, 3-column on desktop, 2 on tablet, 1 on phone | Paper | Each card: mascot bust (cropped head and shoulders, 160px), service name, one line, 3 platform logos | Fade-up stagger; hover lifts the card 4px and shows the neon left rule |
| 3 | **Build / Grow / Automate** (keep the numbered rows; shorten each detail to one line) | White, `border-t` | Mascot trio per pillar (small, 56px avatars overlapping) | Existing neon rule hover |
| 4 | **Free audit banner** (reuse `FreeAudit`) | Forest | As on home | As on home |
| 5 | **Closing** (reuse the home `Closing`) | Forest → **change** to paper so it doesn't sit next to the audit's forest | Sticker burst plus a pointing mascot | Existing |

- **Copy fix:** "Five capabilities" → "Seven capabilities" (or remove the pill).
- **Delete:** `ServicesIndexVisual` (it goes unused once the hero changes).
- **Acceptance:**
  - Hero fits one screen at 1440×900.
  - No section is white directly after white without a divider.
  - All 7 mascots load (no broken images).
  - No horizontal scroll at 390px.

---

## 6. Phase 3: `/services/[slug]` template (7 pages)

**One template, data-driven.** Extend each service in `site-copy.ts` with: `mascot`, `accent`, `logos[]`, `compare` (the `LoopingCompare` data), `points[4]` (names only), and `steps[3]` (title plus one line).

| # | Section | Chapter | Content | Graphics | Motion |
|---|---|---|---|---|---|
| 1 | **Hero** | White, 100dvh | Eyebrow (category plus icon chip) · `DisplayHeading` hero size with the accent tail · one-line intro · `CtaPair` ("Book a call" / "See pricing") · `BrandLogoRow` "Works with" (3–5 logos) | Service mascot at 1.8× column width, bleeding into the gutter (spotlight pattern), side right | Mount entrance; mascot slides in from x+32 and then floats idly; if a mascot video exists, play-then-hold plus mouse-scrub |
| 2 | **Proof widget** | Forest, grid texture, glow | `LoopingCompare` with service metrics (table below). Left: headline question (same hook style as the audit: "Is your **site** slow?") + CTA | Browser-frame widget | Before/after loop, count-ups, deltas, scan line |
| 3 | **What you get** | White | `CheckList` of 4 `points` in two columns, big text | Duotone Phosphor icon chips instead of checks, in the accent color | Stagger fade |
| 4 | **How it works** | Paper | 3 steps with number + display title + one line | A small mascot pose per step (e.g. pointing, laptop, waving), 120px | Steps reveal left→right; a connecting dashed line draws (`pathLength 0→1`, 0.8s) |
| 5 | **FAQ** | White | Keep 3–4 questions maximum | `StickerQuote` accent | Existing accordion |
| 6 | **Other services** | Paper | 6 cards with mascot busts (same as the index grid) | Mascot busts | Hover lift |
| 7 | **Free audit banner** or **Closing** | Forest | Websites and Marketing pages use the audit banner; the others use Closing | | |

**Removed from the template:** the italic "lead" essay, the `restBody` paragraphs, the 6-column outcomes row, the "Weekly read" cadence card, and the `includes` list longer than 4. The text moves into the FAQ or gets cut. This follows the "too much text" rule.

**Per-service `LoopingCompare` content** (all labeled "Illustrative example"):

| Service | Ring metrics | Chart | Rows |
|---|---|---|---|
| Websites | Speed, SEO, Mobile, Accessibility | Monthly leads | Load time 6.8s → 1.2s; form completion 1.9% → 6.4% |
| App development | Rating, Crash-free, Retention, Store rank | Monthly installs | App Store rating 3.1 → 4.7 |
| Marketing | Quality score, CTR, Conv. rate, ROAS | Leads per month | Cost per lead $142 → $48 |
| Sales growth | Response speed, Follow-up, Show rate, Close rate | Booked revenue | Lead response 14h → 4 min |
| AI automation | Tasks automated, Accuracy, Uptime, Coverage | Hours saved per week | Manual steps 23 → 4 |
| AI employees | Answer rate, Resolution, CSAT, Coverage | Conversations handled | After-hours replies 0% → 100% |
| Custom CRM | Data quality, Pipeline visibility, Adoption, Automation | Deals tracked | Leads lost in inbox 31% → 2% |

> **Decision needed (D4):** these numbers are illustrative. Confirm the footnote approach, or supply real anonymized client figures per service.

**Acceptance:**
- All 7 pages render from data, with no per-page components.
- Lighthouse Performance ≥ 90 on mobile.
- Every hero fits 1440×900.
- Every looping widget pauses off screen and stops on click.
- Reduced motion shows the "after" state statically.

---

## 7. Phase 4: `/contact`, legal, 404

### 7.1 `/contact`

| # | Section | Chapter | Details |
|---|---|---|---|
| 1 | **Hero split** | White, 100dvh | Left: "Let's **grow** it" headline, 2 chips ("Reply in 1 day", "No obligation"), email and hours, Google booking button. Right: `ContactFormCard` on a white card with the neon glow behind it. Waving mascot peeking from behind the card's top-left edge (absolutely positioned, `-translate-y-1/2`, 180px) |
| 2 | **Logo marquee** "Platforms we work with" | Paper | `TechMarquee` with paper edge fades (make the fade color a prop) |
| 3 | **Crew strip** "Who you'll talk to" | Forest | Crew lineup cropped at the chest, with names under each, as playful labels (not real staff) |

- **Motion:** mascot wave via a small `rotate` wiggle on the arm? Not possible with a still image, so use a 2-frame crossfade (still ↔ waving pose) every 4s, paused off screen.
- On a successful send, a neon burst sticker pops and the mascot pose switches to a thumbs-up (asset needed).

### 7.2 Legal pages

- **Hero band:** paper chapter, 40vh, with "Privacy Policy" headline and "Last updated" pill. The reading-owl mascot is 200px on the right and hidden on phones.
- **Body:** a two-column layout on desktop. A sticky table of contents on the left (anchors generated from `Section` titles) highlights the current section using IntersectionObserver; the text column stays at `max-w-3xl` on the right.
- **Motion:** headline entrance only. **No** loops and **no** per-paragraph reveals; reading pages stay still.

### 7.3 Marketing 404

- **Layout:** white, 100dvh. Confused otter at 320px, centered above a "This page does **not exist**" display headline and a `CtaPair` ("Back to home" / "See services").
- **Motion:** the mascot floats; the headline gets a single 1-frame "glitch" shift on mount (x ±4px, 2 iterations). Turned off under reduced motion.

---

## 8. Phase 5: Tier B (auth, pay, checkout)

### 8.1 `AuthShell` (login, forgot, reset)

- **Brand panel (left, desktop only):**
  - Forest chapter with grid texture.
  - Laptop mascot pose at 360px.
  - Swap the feature list icons from **Lucide to Phosphor**, to match marketing.
  - `BrandLogoRow` "Your projects, invoices and meetings in one place" stays as text, not logos.
  - Keep the progress-bar preview but use brand colors only: neon, `#22C55E`, `#F59E0B`, `white/20`. That replaces sky and rose.
- **Form column:** unchanged (shadcn), for clarity.
- **Motion:** the brand panel mascot floats; the form gets nothing.

### 8.2 `/pay/[token]` and `/checkout`

- **Add:** a slim forest header bar with the logo, and a "Secure payment" row of card marks (Visa, Mastercard, Amex, Mercado Pago, as static grayscale).
- **No mascots, no motion.** Payment pages must feel calm and trustworthy.

> **Decision needed (D5):** confirm no mascots on payment pages.

---

## 9. Phase 6 (optional): App empty states

- Portal and admin get **one** touch: empty states ("No tickets yet", "No invoices") show a 120px mascot pose plus one line.
- No motion, no other changes.

---

## 10. Cross-cutting rules (apply on every page)

1. **Motion budget:**
   - At most **one** continuously looping element visible per viewport. Loops are the looping compare, mascot float, and marquee.
   - Every loop pauses off screen (`useInView`, not `once`).
2. **Reduced motion:** every new component takes `useReducedMotion()`. Loops show the final ("after") state; entrance animations render immediately; video does not autoplay (poster shown).
   - **Never branch rendered markup or `initial` on `useReducedMotion()`.** It is `null` on the server and `true` on the client, so a branch causes a hydration mismatch. Use the shared `reveal`/`enter` helpers from `src/lib/motion.ts`, or keep the same `initial` and switch the transition to `duration: 0`. Pausing a loop (`animate`) on the reduced flag is fine.
3. **Text ceiling per section:** 1 headline + 1 sentence + ≤ 4 short items + CTAs. Longer copy goes in FAQs.
4. **Chapter rhythm:** no white→white without a divider; no forest→forest adjacency (insert paper).
5. **Logos are claims:** every logo row must be true for the business. Mark illustrative data with a footnote.
6. **Images:**
   - Use `next/image` with explicit `sizes`. Only the hero image or poster gets `priority`.
   - Budgets: mascot JPG ≤ 90KB; hero video ≤ 2MB; any single page ≤ 2.5MB total transfer on first load.
7. **No layout shift:** reserve space for mascots (fixed aspect boxes) and count-ups (`tabular-nums`).
8. **Sizes:** buttons stay `h-14` (marketing heroes) or `h-12` (sections); radius `rounded-action`.
9. **Icons:** Phosphor only in Tiers A and B; Lucide stays inside shadcn app screens.
10. **Breakpoints:** test the same 6 viewports as the homepage (§11.2).
11. **No lone words:** the marketing layout wraps pages in `.mkt-type` (globals.css): h2–h4 get `text-wrap: balance`, body copy/list items/buttons get `text-wrap: pretty`. Hero h1s set their own breaks. When a two-word phrase must never split (an emphasis tail like "they search"), join it with ` ` in the copy, and only where the pair fits the narrowest phone line.

---

## 11. QA protocol (each phase)

### 11.1 Automated

- `npx tsc --noEmit` and `npx eslint` on changed files.
- Playwright script per page that does three things. It scrolls through gradually, so reveals trigger. It asserts that no element still has `opacity < 1` after the scroll, that `scrollWidth == clientWidth`, and that there are no broken images (`naturalWidth > 0`). It also screenshots every section.

### 11.2 Viewports

| Size | Device |
|---|---|
| 390×844 | Phone |
| 820×1180 | iPad Air portrait |
| 1024×1366 | iPad Pro portrait |
| 1180×720 | iPad landscape in Safari |
| 1280×800 | Laptop |
| 1440×900 | Desktop |

### 11.3 Manual

- Reduced motion on (macOS setting): every page readable, nothing hidden.
- Keyboard: tab through every CTA; focus rings are visible (neon ring).
- Lighthouse mobile: Performance ≥ 90, Accessibility ≥ 95, CLS < 0.05.

---

## 12. Sequencing and effort

| Phase | Deliverable | Est. effort | Depends on | Ships as |
|---|---|---|---|---|
| 0 | Motion module, brand primitives, tokens, header light routes, homepage refactor with no visual change | 1 day | none | 1 commit, homepage unchanged |
| 1 | Asset generation (3 mascots + 5 poses × 7 characters, logos) | Diego-side, ~1–2 days | none (parallel) | Asset folder commit |
| 2 | `/services` index | 0.5–1 day | 0, partial 1 (busts) | 1 commit |
| 3 | `/services/[slug]` template + 7 data entries | 1.5–2 days | 0, 1 | 1 commit (template) + 1 (data) |
| 4 | Contact, legal ×2, 404 | 1 day | 0, 1 (poses) | 1 commit |
| 5 | Auth shell, pay, checkout | 0.5 day | 0, 1 (laptop pose) | 1 commit |
| 6 | App empty states (optional) | 0.5 day | 1 | 1 commit |

**Interim rule while assets are missing:** pages use existing crew members as stand-ins (fox for marketing, otter for websites, panda for sales growth and CRM). New mascots get dropped into the data map later with no code change.

---

## 13. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Too much motion makes inner pages feel busy or slow | Bounce, Lighthouse drop | Motion budget (§10.1), pause off screen, one loop per viewport |
| Generated mascots don't match the existing style | Brand looks inconsistent | Strict generation spec (§4.1); review all 7 side by side before any code uses them |
| Illustrative before/after numbers read as promises | Trust or legal | Footnote on every widget; swap in real anonymized data when available (D4) |
| Logo use implies partnership | Trademark complaints | Only tools actually used, neutral labels ("Works with", "Audited with"), no "partner" wording |
| Large media weight | Slow mobile loads | Budgets (§10.6); posters; lazy-load below the fold |
| Refactor breaks the homepage | Regression | Phase 0 acceptance requires identical screenshots |

---

## 14. Decisions needed from Diego

| # | Question | Recommendation |
|---|---|---|
| D1 | Keep portal/admin (Tier C) out of scope? | **Yes**, empty states only (Phase 6) |
| D2 | Custom CRM: reuse the red panda or a new character? | **New character** (each service gets a face) |
| D3 | Which AI and automation tools to show as logos? | Only the ones actually in use |
| D4 | Illustrative numbers vs. real client data in service widgets? | Start illustrative with footnotes; replace per service as real data comes in |
| D5 | Mascots on payment pages? | **No**; trust row only |
| D6 | Generate mascot videos for the new characters? | Later (Phase 5+); start with floating stills |
| D7 | Service page closing: audit banner for all 7, or only websites and marketing? | Only websites and marketing; Closing for the rest |
