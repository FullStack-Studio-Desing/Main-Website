---
title: "How to Track Phone Calls From Ads: 2026 Setup Guide"
description: "How to track phone calls from ads on Google, Facebook and your website: free setup steps, what call tracking software costs, and which numbers matter."
date: 2026-12-29
author: FullStack Studio Design
category: Advertising
keywords: how to track phone calls from ads, call tracking for small business, google ads call tracking, call tracking software cost, track calls from facebook ads
image: /blog/how-to-track-phone-calls-from-ads/hero.webp
imageAlt: "Heating company owner answering a customer call, the kind you can count once you know how to track phone calls from ads"
---

To track phone calls from ads, turn on call reporting in Google Ads, add Google's website call tag so ad visitors see a forwarding number, and use a call tracking service for Facebook, print and everything else. The Google part is free to set up. Software starts at about $50 a month.

If customers call you and you only count web forms, your reports are missing sales. You may be about to switch off the campaign that makes the phone ring. This guide covers each method, the real costs, and the few numbers worth checking every week.

![How to track phone calls from ads at a glance: 60-second default call length in Google Ads, 39% of answered paid search calls are leads, 43% of those convert on the call, software from $50 a month](/blog/how-to-track-phone-calls-from-ads/overview.webp "At a glance")

## Why calls deserve their own tracking

Invoca studied [more than 70 million calls](https://www.invoca.com/blog/lead-conversion-rate-benchmarks) across 10 industries for its 2026 benchmarks. For calls that came from paid search:

- 39% of answered calls were real leads
- 43% of those leads converted on the call

Multiply the two and about 17 of every 100 answered calls end in a sale or booking. Here is the same sum by channel:

![Bar chart of sales or bookings per 100 answered calls by channel: ChatGPT 20, Google Business Profile 18, paid search 17, organic search 15, paid social 14](/blog/how-to-track-phone-calls-from-ads/calls-by-channel.webp "Sales or bookings per 100 answered calls. Our calculation from Invoca's 2026 benchmarks.")

Two lessons. Calls are worth counting. But most calls are *not* leads, so a raw call count will fool you as well. You need to know which calls were good.

## How to track phone calls from ads: 4 methods

| Method | What it counts | Cost | Best for |
| --- | --- | --- | --- |
| Google call reporting | Calls straight from a Google ad | Free (you pay for the click) | Everyone on Google Ads |
| Google website call tag | Calls from your site after an ad click | Free | Everyone on Google Ads |
| Click-to-call event in GA4 | Taps on your phone number | Free | A quick first look at all traffic |
| Call tracking software | Calls from any source, with recordings | From about $50 a month | Two or more channels |

![Four setup steps in order: Google ad calls, website calls, phone taps in GA4, then call tracking software](/blog/how-to-track-phone-calls-from-ads/setup-order.webp "Set them up in this order")

### 1. Track calls made from your Google ads

This covers people who tap the phone number in the ad and never visit your site.

1. Add a **call asset** with your business number to the campaign.
2. Turn on **call reporting**. Google shows a [forwarding number](https://support.google.com/google-ads/answer/2454052?hl=en-GB) and sends the call to your real line.
3. Go to **Goals > Summary > Create conversion action**, choose **Conversions from phone calls**, then **Calls from ads**.
4. Set the minimum call length. [Google's default is 60 seconds](https://support.google.com/google-ads/answer/6100664?hl=en).

Google charges a tap on the number like a normal click on the ad. Where call recording is available, Google can also [judge calls from the recording](https://support.google.com/google-ads/answer/6095882?hl=en) instead of using length alone.

**Still using call-only ads?** Act now. Google stopped letting advertisers create them in February 2026, and existing ones [stop showing in February 2027](https://support.google.com/google-ads/answer/16598240?hl=en). Replace them with responsive search ads that include a call asset.

### 2. Track calls from your website after an ad click

Many people click the ad, read your page and then call. Without this step, those calls look like nothing happened.

1. Create a second conversion action and choose **Calls from website visits**.
2. Install the Google tag and the phone snippet. [Google recommends Tag Manager](https://support.google.com/google-ads/answer/6095883?hl=en) for this.
3. The snippet swaps the number on your page for a forwarding number, but only for people who came from your ad.
4. Wait up to an hour, click your own ad once, and check that the number changed. Then call it.

Look at every place your number appears: the header, the footer, the contact page and the mobile button. A number inside an image cannot be swapped.

### 3. Count phone taps in Google Analytics

Set up an event in GA4 that fires when someone taps a phone link, using Tag Manager with a trigger for links that start with `tel:`. Then mark it as a key event.

Know the limit. This counts taps, not calls. Google says the same about its own click tracking: it can [only track the clicks, not the phone calls themselves](https://support.google.com/google-ads/answer/6100664?hl=en). Some people tap and hang up. People on a computer read the number and dial by hand, so you never see them.

### 4. Use call tracking software for everything else

A call tracking service gives you a pool of phone numbers that all ring your normal line. You put a different number on each source: one for Facebook, one for the truck, one for the postcard. On your website, the number changes based on where the visitor came from.

You also get recordings, missed-call alerts and a caller list you can send to your CRM. Choose this once you run two or more channels, or when you want to know which calls turned into jobs.

## How to track calls from Facebook and Instagram ads

Meta can report calls from its call ads, but with less detail. According to [Invoca's guide](https://www.invoca.com/blog/facebook-click-to-call-ads-5-things-marketers-need-to-know), Meta shows an estimated "calls placed" number plus calls that lasted 20 and 60 seconds. It does not tell you which caller came from which ad, or whether they bought.

For a small budget, do this:

1. Send the ad to a [landing page](/blog/landing-page-vs-homepage-for-ads) built for that offer.
2. Put a tracking number used only for Meta on that page.
3. Ask every new caller, "How did you hear about us?" and write it down.
4. When you spend enough to justify it, connect your call tracking tool to Meta so real calls feed back into the campaign.

## What call tracking software costs

These are entry-level prices we found in December 2026.

| Tool | Entry price per month | What you get |
| --- | --- | --- |
| CallRail | $50 | 5 local numbers, 250 minutes, 25 texts |
| WhatConverts | $50, or $40 on an annual plan | $30 of usage credit |
| CallTrackingMetrics | $79 | Included usage is not published |

The CallRail price is from [its pricing page](https://www.callrail.com/pricing). The other two come from [WhatConverts' comparison](https://www.whatconverts.com/blog/call-tracking-pricing/), which lists the same CallRail plan at $55. WhatConverts sells one of these tools, so confirm the price and the billing period before you sign up.

Watch the extras. CallRail lists $3 for each additional local number and about 5 to 6 cents for each additional minute. For a shop with 200 calls a month at three minutes each, that is 600 minutes. You would pay for 350 extra minutes, or roughly $18 to $21 on top of the plan.

## Which calls should count?

Count too many and Google's bidding will chase wrong numbers. Count too few and it has nothing to learn from.

- **Start with 60 seconds.** Then listen to or look up 20 recent calls. If real customers book in 40 seconds, lower the limit.
- **Raise it if your phone menu is long.** A 30-second greeting plus hold time can turn a hang-up into a "conversion."
- **Separate new from existing customers.** Someone asking about an invoice is not a lead.
- **Mark the result.** Booked, not booked, not a lead. Three choices are enough.

### Why cost per call can mislead you

An example with made-up numbers. Two campaigns spend $1,000 each:

| | Campaign A | Campaign B |
| --- | --- | --- |
| Calls | 25 | 14 |
| Cost per call | $40 | $71 |
| Booked jobs | 5 | 7 |
| Cost per booked job | $200 | $143 |

On cost per call, A wins easily. On booked jobs, B is the one to grow. You only see that if someone records what happened on each call.

## Will tracking numbers hurt your local SEO?

Not when they are set up properly. Number swapping changes what a visitor sees, while your real number stays in the page code that Google reads.

Your Google Business Profile needs more care. Local search firm Sterling Sky [recommends](https://www.sterlingsky.ca/call-tracking-and-local-seo-5-myths-busted/) putting the tracking number as the primary phone and your real number as an additional phone. It says it has done this for years without trouble. A reader in the comments reported a suspension after the same change, though. If the profile brings in much of your work, the safe choice is to leave your real number there and track calls everywhere else. Our [Google Business Profile guide](/blog/google-business-profile-optimization-guide) covers the rest of the setup.

Keep your real number on directory listings such as Yelp too.

## Recording calls: get consent first

Federal law allows recording when one person on the call agrees. Some states want everyone to agree. Law firm Kilpatrick [lists 13 of them](https://ktslaw.com/en/Blog/GlobalPrivacy-and-CybersecurityLaw/2024/7/Wiretap-Laws-in-the-United-States) as of July 2024: California, Connecticut, Delaware, Florida, Illinois, Maryland, Massachusetts, Montana, Nevada, New Hampshire, Oregon, Pennsylvania and Washington.

If you and the caller are in different states, the stricter rule is the safer one to follow. The simple answer is to play "This call may be recorded" at the start of every call. Medical offices and law firms have extra privacy duties, so ask a lawyer before you turn recording on.

## The weekly 10-minute check

Open the report every Monday and write down five numbers per channel:

1. Calls received
2. Calls answered
3. Real leads
4. Booked jobs
5. Cost per booked job

If many calls go unanswered, fix that before touching the ads. A missed call from an ad costs the same as an answered one. An [AI receptionist](/blog/ai-receptionist-for-small-business) or an answering service can cover evenings and lunch breaks. To see where calls fit in the bigger picture, read [what is a sales funnel](/blog/what-is-a-sales-funnel).

## When to get help

A careful owner can set up method 1 in under an hour. Methods 2 and 4 touch your website code, and small errors stay hidden for months. Get help if your number does not swap, if calls are counted twice, or if you want booked jobs from your CRM sent back to Google.

Conversion tracking is part of our [marketing service](/services/marketing) on the Growth plan, at $1,500 a month plus your ad spend. Every landing page we build, from $1,200, includes it as well. See the [pricing page](/pricing).

:::cta
Not sure which ads make your phone ring? Get a free audit of your ads, website and tracking.
:::

## Frequently asked questions

### How do I track phone calls from ads for free?

Use Google Ads call reporting for calls made from the ad and Google's website call tag for calls made after a click. Neither has a setup fee. For Meta ads, use its built-in call numbers and ask callers how they found you.

### How long should a call be to count as a conversion?

Google's default is 60 seconds, and it is a fair starting point. Check 20 recent calls and change the limit if your real customers usually book faster.

### Can Google Analytics track phone calls?

Not on its own. GA4 can count taps on a phone link, but it cannot tell if the call connected. You need Google's forwarding numbers or call tracking software for that.

### How much does call tracking cost for a small business?

Entry plans run from about $50 to $79 a month in December 2026, plus extra minutes and numbers. Tracking calls from Google Ads alone has no software cost.

### Do I have to change my business phone number?

No. Tracking numbers forward to the line you already use. Keep your real number on your sign, your invoices and your directory listings.
