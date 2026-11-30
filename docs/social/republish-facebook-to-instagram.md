# Republish today's Facebook post to Instagram

Mirrors the latest live photo post on the **fullstackstudiodesign** Facebook Page to the linked Instagram account (`@fullstackstudiodesign`) using Agent Dashboard Meta Graph wiring for dashboard **project 50** (Main Website).

## Prerequisites

- Agent Dashboard Meta connection: Page token with `pages_manage_posts` + `instagram_content_publish`
- Facebook Page `861462933725518` (fullstackstudiodesign)
- Instagram Business/Creator account assigned to the Meta app in Business Manager (not only a page-backed placeholder)

## Authorize Instagram for the Agents Dashboard app

If republish fails with **Graph `(#10) Application does not have permission for this action`** on `/{ig-user-id}/media`, the Page token already includes `instagram_content_publish`, but the **Instagram asset is not assigned to the app** (common when the Page only exposes a **page-backed** Instagram account).

Pre-flight (from Main Website repo):

```bash
node .verify/probe-meta-instagram-auth.mjs
```

When blocked, expect `linkage: "page-backed"`, `metaAppId: 1447828844177022`, and `ready: false`.

### Meta Business Manager

1. Open [business.facebook.com](https://business.facebook.com) → **Settings** (gear) → **Accounts** → **Instagram accounts**.
2. Select **@fullstackstudiodesign** (IG user id `17841479845155469` when page-backed).
3. **Add assets** / **Assign partners** → **Apps** → choose **Agents Dashboard - Integration** (`1447828844177022`) and grant content publishing access for that Instagram account.
4. Confirm the Facebook Page **fullstackstudiodesign** (`861462933725518`) remains linked to the same Instagram account.

### Agent Dashboard

1. **Settings** → **Meta account** → **Reconnect** (re-issue the Page token after the asset assignment).
2. Re-run `node .verify/probe-meta-instagram-auth.mjs` until `ready: true` and a non-null `containerId`.
3. Publish: `node scripts/republish-facebook-to-instagram.mjs --media-id 6`.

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

| Symptom | Likely cause | Fix |
|--------|----------------|-----|
| `(#10)` on `/{ig-id}/media` | App not assigned to Instagram asset (often **page-backed** `connected_page_backed_instagram_account`) | [Authorize Instagram for the app](#authorize-instagram-for-the-agents-dashboard-app) |
| Token lacks `instagram_content_publish` | OAuth scopes stale | Reconnect Meta in Agent Dashboard Settings |
| Dry run OK, live publish fails | Same as #10 — dry run does not hit Graph `media` | Run `node .verify/probe-meta-instagram-auth.mjs` |

Today's FB post (mirrors to IG) was verified on the Page feed; Instagram publish stays blocked until Business Manager assignment + reconnect.