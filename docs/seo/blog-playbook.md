# Nightly SEO blog playbook

Goal: rank FullStack Studio Design on page one in the US for searches by business owners who want
more sales, advertising, websites, SEO, CRM and AI automation. Two new posts are written every
night and go live the same night (Diego, 2026-12-20): start by merging `origin/main` into
`seo` (other work lands on main), commit the posts on `seo`, build, push `seo`, then fast-forward
`main` to `seo` (`git checkout main && git merge --ff-only seo`) and push `main`. Vercel deploys
`main` to production. Never force-push either branch.

## How a post is built

1. `content/blog/<slug>.md`: front matter (`title`, `description`, `date`, `author`, `category`,
   `keywords`, `image`, `imageAlt`) and a Markdown body. Supported: `##`/`###` headings, paragraphs,
   `-` and `1.` lists, `>` quotes, `| tables |`, `![alt](/blog/<slug>/file.webp "caption")` images,
   `**bold**`, `*italic*`, `[links](/path)`, and a `:::cta ... :::` block (free-audit button).
2. Images are 1600x900 WebP in `public/blog/<slug>/`. On-brand graphics come from a JSON spec in
   `content/blog/images/<slug>.json` rendered with `node scripts/blog-images/render.mjs <spec>`
   (kinds: `hero`, `bars`, `steps`). Every post has a hero plus at least two in-body images.
   **Covers are never text only (Diego's rule).** The cover (`hero.webp`, shown on the blog page
   cards and at the top of the post) must be a picture. Make it a realistic photo with Canva:
   `generate-image` (16:9, editorial photo of a US small business owner in the post's industry, no
   text or logos), then `create-design` with that media id as the only reference and a brief of
   "only the referenced photo, full-bleed, no text", then `export-design` as JPG 1600x900, download
   the URL with curl and convert to WebP. If `create-design` says there are not enough AI credits,
   `copy-design` an earlier full-bleed cover, swap the photo with `edit-design-v2` (`update_fill`),
   commit and export the copy; that path uses no AI credits. Put the rendered `hero` graphic in the body as
   `overview.webp` right after the intro. If Canva fails, retry up to 3 times. Only if it still
   fails, use the rendered `hero` graphic as the cover (it includes a chart illustration), and say
   so in the run summary. Before pushing, look at every new cover image.
3. A `## Frequently asked questions` section with `###` questions becomes FAQPage schema
   automatically. Posts also get BlogPosting + BreadcrumbList schema, a generated 1200×630 Open
   Graph / Twitter card, and a sitemap entry with no extra work.
4. Posts dated in the future stay hidden until a build on or after that date.

## Quality bar (every post)

- One primary keyword with clear US commercial intent, in the title, slug, description, first
  paragraph, one `##` heading and the hero alt text. Two to four secondary keywords.
- 1,300 to 2,000 words. Lead with a direct answer (featured-snippet style) in the first section.
- At least one table or list of real numbers. Cite current sources with outbound links. Search the
  web for fresh data; never invent statistics or client results. Label illustrative examples.
- 2 to 4 internal links to `/services/...`, `/pricing` or `/contact`, plus links to related posts.
- Title under 65 characters where possible; description 140 to 160 characters.
- Plain, confident, helpful writing. No filler. US English.
- Do not repeat a primary keyword already covered (check `content/blog/`).
- Run `npx next build` before pushing. Never push to `main` if the build fails.

## Keyword backlog (take from the top, mark done with the post slug)

- [x] small business website cost: how-much-does-a-small-business-website-cost
- [x] google ads vs meta ads: google-ads-vs-meta-ads-for-small-business
- [x] how to get more customers for a small business: how-to-get-more-customers-for-a-small-business
- [x] how much does SEO cost per month (US): how-much-does-seo-cost-per-month
- [x] local SEO checklist for small businesses: local-seo-checklist-for-small-businesses
- [x] how much should a small business spend on marketing: how-much-should-a-small-business-spend-on-marketing
- [x] why your website is not getting leads: why-your-website-is-not-getting-leads
- [x] how long does SEO take to work: how-long-does-seo-take-to-work
- [x] Facebook ads cost for small business: facebook-ads-cost-for-small-business
- [x] Google Business Profile optimization guide: google-business-profile-optimization-guide
- [x] landing page vs homepage for ads: landing-page-vs-homepage-for-ads
- [x] speed to lead: speed-to-lead-5-minute-response
- [x] custom CRM vs HubSpot for small business: custom-crm-vs-hubspot-for-small-business
- [x] AI receptionist for small business: ai-receptionist-for-small-business
- [x] signs you need a website redesign: signs-you-need-a-website-redesign
- [x] how to choose a web design company: how-to-choose-a-web-design-company
- [x] conversion rate optimization for small business websites: conversion-rate-optimization-for-small-business
- [x] marketing agency vs in-house marketing team: marketing-agency-vs-in-house-marketing-team
- [x] Google Ads for contractors and home services: google-ads-for-contractors
- [x] Google Ads for dentists: google-ads-for-dentists
- [x] Google Ads for law firms: google-ads-for-law-firms
- [x] lead generation for home service businesses: lead-generation-for-home-service-businesses
- [x] what is a sales funnel (with examples): what-is-a-sales-funnel
- [x] how to track phone calls from ads: how-to-track-phone-calls-from-ads
- [x] retargeting ads explained for small business: retargeting-ads-for-small-business
- [x] Core Web Vitals explained for business owners: core-web-vitals-explained-for-business-owners
- [x] email marketing for small business: email-marketing-for-small-business
- [x] Shopify vs WordPress for small business: shopify-vs-wordpress-for-small-business
- [x] AI automation ideas for small business: ai-automation-ideas-for-small-business
- [x] how to get more Google reviews: how-to-get-more-google-reviews
- [x] how to show up in ChatGPT and Google AI answers (generative engine optimization for small business): how-to-show-up-in-chatgpt
- [x] how much do Google Ads cost per month for a small business: how-much-do-google-ads-cost-per-month
- [ ] best CRM for contractors
- [ ] AI chatbot for small business website: cost and benefits
- [ ] website maintenance cost per month
- [ ] SEO for dentists
- [ ] SEO for contractors
- [ ] Local Services Ads vs Google Ads
- [ ] small business advertising ideas that bring customers
- [ ] how much does it cost to build an app for a small business
