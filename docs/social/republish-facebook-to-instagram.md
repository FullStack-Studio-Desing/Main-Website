# Republish today's Facebook post to Instagram

Mirrors the latest live photo post on the **fullstackstudiodesign** Facebook Page to the linked Instagram account (`@fullstackstudiodesign`) using Agent Dashboard Meta Graph wiring for dashboard **project 50** (Main Website).

## Prerequisites

- Agent Dashboard Meta connection: Page token with `pages_manage_posts` + `instagram_content_publish`
- Facebook Page `861462933725518` (fullstackstudiodesign)
- Instagram Business/Creator account assigned to the Meta app in Business Manager (not only a page-backed placeholder)

## Publish (Instagram only, same caption + art as today's FB post)

```bash
node scripts/republish-facebook-to-instagram.mjs
# or pick the media row explicitly:
node scripts/republish-facebook-to-instagram.mjs --media-id 6
```

Dry run:

```bash
node scripts/republish-facebook-to-instagram.mjs --dry-run --media-id 6
```

Build Agent Dashboard publish bundle if missing:

```bash
cd /Volumes/Comcreate/agentsDashboard && npm run build:meta-publish
```

## Verify on Instagram

After a successful run, note `instagramMediaId` in the CLI output, then:

```bash
cd /Volumes/Comcreate/agentsDashboard && npm run build:meta-ig-verify
node .verify/verify-instagram-live.mjs <instagramMediaId>
```

Expect `live: true` and a `permalink`.

## Troubleshooting

Graph error `(#10) Application does not have permission for this action` on `/{ig-id}/media` usually means the app is not authorized for that Instagram asset (common with **page-backed** Instagram accounts). Fix in Meta Business Settings: assign the Instagram account to the app, or link a classic Instagram Business account to the Page, then **Reconnect Meta account** in Agent Dashboard Settings.