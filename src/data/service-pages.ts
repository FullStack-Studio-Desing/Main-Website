import type { ServiceSlug } from "@/data/site-copy";
import type { LoopingCompareProps } from "@/components/graphics/LoopingCompare";

/**
 * Short-form content for the service detail pages (/services/[slug]). The long
 * copy in site-copy.ts stays as the source for metadata and other pages; these
 * pages follow the "one sentence, four names" rule from the rollout plan.
 *
 * Every number in `compare` is illustrative and carries the footnote.
 */

/** Icon keys for the "What you get" points; mapped to Phosphor in the template. */
export type PointIcon =
  | "paint"
  | "mobile"
  | "search"
  | "chart"
  | "rocket"
  | "refresh"
  | "google"
  | "meta"
  | "browser"
  | "mail"
  | "calendar"
  | "target"
  | "path"
  | "bolt"
  | "sync"
  | "handoff"
  | "chat"
  | "book"
  | "kanban"
  | "contacts"
  | "shield";

export type ServicePage = {
  /** One short sentence under the hero headline. */
  intro: string;
  /** Exactly four names, 1-4 words each. */
  points: readonly { label: string; icon: PointIcon }[];
  /** Three steps, one line each. */
  steps: readonly { title: string; line: string }[];
  /** Question headline over the before/after card, last words highlighted. */
  compareHook: { headline: string; emphasis: string; line: string };
  compareCta: { label: string; href: string };
  compare: LoopingCompareProps;
  faqs: readonly { q: string; a: string }[];
};

const FOOTNOTE = "Illustrative example. Your numbers will differ.";
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

export const servicePages: Record<ServiceSlug, ServicePage> = {
  websites: {
    intro: "Fast, custom sites that turn visitors into booked calls.",
    points: [
      { label: "Custom design", icon: "paint" },
      { label: "Mobile-first build", icon: "mobile" },
      { label: "SEO foundations", icon: "search" },
      { label: "Conversion tracking", icon: "chart" },
    ],
    steps: [
      { title: "Map the offer", line: "Who you sell to and which pages do the heavy lifting." },
      { title: "Design and build", line: "Custom layout, built for speed and every screen size." },
      { title: "Launch and iterate", line: "Tracking goes live, then we tune from real behavior." },
    ],
    compareHook: {
      headline: "Is your site",
      emphasis: "too slow to sell?",
      line: "Here is what a rebuild can do in 90 days.",
    },
    compareCta: { label: "Get my free audit", href: "#free-audit" },
    compare: {
      url: "yourbusiness.com",
      afterLabel: "After 90 days",
      label: "Example · Local service business",
      score: { label: "Site score", before: 41, after: 94 },
      chart: {
        label: "Monthly leads",
        value: { before: 18, after: 61 },
        trend: {
          before: [17, 19, 16, 18, 17, 19, 18, 16, 18, 17, 19, 18],
          after: [18, 21, 25, 29, 33, 37, 41, 45, 49, 53, 57, 61],
        },
      },
      rings: [
        { label: "Speed", before: 34, after: 96 },
        { label: "SEO", before: 52, after: 98 },
        { label: "Mobile", before: 47, after: 97 },
        { label: "Accessibility", before: 63, after: 95 },
      ],
      rowsLabel: "Key numbers",
      rows: [
        { term: "Load time", before: "6.8s", after: "1.2s" },
        { term: "Form completion", before: "1.9%", after: "6.4%" },
        { term: "Bounce rate", before: "71%", after: "38%" },
      ],
      footnote: FOOTNOTE,
    },
    faqs: [
      {
        q: "Do you rebuild from scratch or improve what we have?",
        a: "Both. We tell you which path fits before you spend.",
      },
      {
        q: "Who writes the copy?",
        a: "We draft the conversion copy with you. You bring the product truth, we shape it.",
      },
      {
        q: "Is maintenance included?",
        a: "Yes. Updates and maintenance ship with every plan. Full redesigns are scoped into Growth and Scale.",
      },
    ],
  },

  "app-development": {
    intro: "Native iOS and Android apps, designed, built and shipped by one team.",
    points: [
      { label: "iOS and Android", icon: "mobile" },
      { label: "Product design", icon: "paint" },
      { label: "Store submission", icon: "rocket" },
      { label: "Ongoing updates", icon: "refresh" },
    ],
    steps: [
      { title: "Define the job", line: "One core workflow, clear metrics, a focused first release." },
      { title: "Design and build", line: "Native-feeling UI wired into the systems you already run." },
      { title: "Ship and iterate", line: "Store launch, crash monitoring and monthly improvements." },
    ],
    compareHook: {
      headline: "Is your app",
      emphasis: "getting deleted?",
      line: "Here is what a focused rebuild can look like.",
    },
    compareCta: { label: "Book a call", href: "/contact" },
    compare: {
      url: "apps.apple.com/your-app",
      afterLabel: "After launch",
      label: "Example · Booking app",
      score: { label: "App health", before: 46, after: 92 },
      chart: {
        label: "Monthly installs",
        value: { before: 1200, after: 4850 },
        trend: {
          before: [1180, 1240, 1150, 1210, 1260, 1190, 1220, 1170, 1230, 1250, 1180, 1200],
          after: [1200, 1450, 1710, 2000, 2320, 2640, 2970, 3310, 3660, 4020, 4430, 4850],
        },
      },
      rings: [
        { label: "Rating", before: 62, after: 94 },
        { label: "Stability", before: 71, after: 99 },
        { label: "Retention", before: 38, after: 90 },
        { label: "Store rank", before: 29, after: 91 },
      ],
      rowsLabel: "Key numbers",
      rows: [
        { term: "App Store rating", before: "3.1", after: "4.7" },
        { term: "Crash-free sessions", before: "94.2%", after: "99.8%" },
        { term: "Day-30 retention", before: "9%", after: "24%" },
      ],
      footnote: FOOTNOTE,
    },
    faqs: [
      {
        q: "Native or cross-platform?",
        a: "We pick per product: native when feel and device features matter most, a shared codebase when speed to both stores wins.",
      },
      {
        q: "Do you handle App Store and Play submission?",
        a: "Yes. We prepare builds, assets and listing copy. You keep the developer accounts.",
      },
      {
        q: "Can the app connect to our existing systems?",
        a: "Yes. We integrate with the APIs and backend you already run.",
      },
    ],
  },

  marketing: {
    intro: "SEO and paid campaigns managed against real leads, not vanity metrics.",
    points: [
      { label: "SEO program", icon: "search" },
      { label: "Google Ads", icon: "google" },
      { label: "Meta Ads", icon: "meta" },
      { label: "Weekly report", icon: "chart" },
    ],
    steps: [
      { title: "Baseline the demand", line: "Audit search, competitors and where your leads come from." },
      { title: "Launch the mix", line: "SEO fixes and campaigns go live with tracking in place." },
      { title: "Report and reallocate", line: "Weekly numbers, and budget moves to what earns." },
    ],
    compareHook: {
      headline: "Are your ads",
      emphasis: "burning cash?",
      line: "Here is what 90 days of managed campaigns can look like.",
    },
    compareCta: { label: "Get my free audit", href: "#free-audit" },
    compare: {
      url: "ads.yourbusiness.com",
      afterLabel: "After 90 days",
      label: "Example · Google and Meta campaigns",
      score: { label: "Campaign score", before: 44, after: 91 },
      chart: {
        label: "Leads per month",
        value: { before: 23, after: 96 },
        trend: {
          before: [22, 25, 21, 24, 23, 20, 24, 22, 25, 23, 21, 23],
          after: [23, 28, 34, 41, 48, 55, 62, 69, 76, 83, 90, 96],
        },
      },
      rings: [
        { label: "Quality score", before: 48, after: 92 },
        { label: "CTR", before: 39, after: 90 },
        { label: "Conv. rate", before: 42, after: 93 },
        { label: "ROAS", before: 35, after: 91 },
      ],
      rowsLabel: "Key numbers",
      rows: [
        { term: "Cost per lead", before: "$142", after: "$48" },
        { term: "Click-through rate", before: "1.4%", after: "5.8%" },
        { term: "Return on ad spend", before: "1.6x", after: "4.9x" },
      ],
      footnote: FOOTNOTE,
    },
    faqs: [
      {
        q: "How fast will SEO show results?",
        a: "Organic movement usually takes a few months. Paid campaigns can bring leads much sooner.",
      },
      {
        q: "Do you manage the ad budget?",
        a: "Yes, on Growth and Scale. You fund the media spend, we manage targeting, creative and pacing.",
      },
      {
        q: "What do I see every week?",
        a: "A short report on traffic, leads and spend, and what we change next.",
      },
    ],
  },

  "sales-growth": {
    intro: "Funnels and follow-up that turn more inquiries into booked revenue.",
    points: [
      { label: "Landing pages", icon: "browser" },
      { label: "Follow-up sequences", icon: "mail" },
      { label: "Booking flows", icon: "calendar" },
      { label: "Close tracking", icon: "target" },
    ],
    steps: [
      { title: "Trace the path", line: "Follow every lead from first click to closed deal." },
      { title: "Fix the weak links", line: "Rebuild the pages, follow-ups and booking steps that leak." },
      { title: "Measure the close", line: "Track booked calls and revenue, then tune monthly." },
    ],
    compareHook: {
      headline: "Are your leads",
      emphasis: "going cold?",
      line: "Here is what a rebuilt funnel can look like.",
    },
    compareCta: { label: "Book a call", href: "/contact" },
    compare: {
      url: "yourbusiness.com/book",
      afterLabel: "After 90 days",
      label: "Example · Sales pipeline",
      score: { label: "Pipeline score", before: 38, after: 92 },
      chart: {
        label: "Booked revenue",
        value: { before: 18400, after: 52900 },
        format: usd,
        trend: {
          before: [18100, 18900, 17600, 18300, 19000, 17900, 18500, 18200, 18800, 17700, 18600, 18400],
          after: [18400, 21000, 23800, 26700, 29600, 32600, 35700, 38800, 42000, 45400, 49100, 52900],
        },
      },
      rings: [
        { label: "Response speed", before: 21, after: 97 },
        { label: "Follow-up", before: 33, after: 94 },
        { label: "Show rate", before: 52, after: 91 },
        { label: "Close rate", before: 40, after: 90 },
      ],
      rowsLabel: "Key numbers",
      rows: [
        { term: "Lead response time", before: "14 hours", after: "4 min" },
        { term: "Booked calls that show", before: "48%", after: "81%" },
        { term: "Close rate", before: "14%", after: "27%" },
      ],
      footnote: FOOTNOTE,
    },
    faqs: [
      {
        q: "Do we need a big sales team for this to work?",
        a: "No. Small teams often see the biggest lift, because every lead matters more.",
      },
      {
        q: "Can this connect to our existing CRM?",
        a: "Yes. Sequences and tracking feed the tools you already use.",
      },
      {
        q: "Which plan includes it?",
        a: "Landing pages and tracking come with Growth. Full funnel work is included on Scale.",
      },
    ],
  },

  "ai-automation": {
    intro: "Workflows that move leads and data for you, with humans on the calls that matter.",
    points: [
      { label: "Lead routing", icon: "path" },
      { label: "Auto follow-ups", icon: "bolt" },
      { label: "Tool sync", icon: "sync" },
      { label: "Human handoff", icon: "handoff" },
    ],
    steps: [
      { title: "Find the drag", line: "Map the repetitive steps that eat your team's week." },
      { title: "Build the flows", line: "Automations across your tools, with review points built in." },
      { title: "Tune from reality", line: "Watch real runs, fix edge cases, add the next flow." },
    ],
    compareHook: {
      headline: "Is busywork",
      emphasis: "eating your week?",
      line: "Here is what automating the back office can look like.",
    },
    compareCta: { label: "Book a call", href: "/contact" },
    compare: {
      url: "ops.yourbusiness.com",
      afterLabel: "After 60 days",
      label: "Example · Order intake",
      score: { label: "Automation score", before: 27, after: 93 },
      chart: {
        label: "Hours saved per week",
        value: { before: 2, after: 31 },
        delta: "+29 hrs",
        trend: {
          before: [2, 1, 2, 2, 1, 2, 2, 1, 2, 2, 2, 2],
          after: [2, 5, 8, 11, 14, 17, 19, 22, 24, 27, 29, 31],
        },
      },
      rings: [
        { label: "Tasks automated", before: 18, after: 91 },
        { label: "Accuracy", before: 72, after: 98 },
        { label: "Uptime", before: 84, after: 99 },
        { label: "Coverage", before: 25, after: 92 },
      ],
      rowsLabel: "Key numbers",
      rows: [
        { term: "Manual steps per order", before: "23", after: "4" },
        { term: "Time to invoice", before: "3 days", after: "10 min" },
        { term: "Data entry errors a week", before: "9", after: "1" },
      ],
      footnote: FOOTNOTE,
    },
    faqs: [
      {
        q: "Will this replace our team?",
        a: "No. It removes busywork so your team can sell and deliver. Humans stay in the loop for judgment calls.",
      },
      {
        q: "What tools do you automate with?",
        a: "The ones you already use: site chat, CRM, email, calendars and common ops tools.",
      },
      {
        q: "Which plan includes it?",
        a: "Automation builds are included on Scale. Growth clients can add scoped projects.",
      },
    ],
  },

  "ai-employees": {
    intro: "They answer, book and hand off around the clock, in your voice.",
    points: [
      { label: "24/7 site chat", icon: "chat" },
      { label: "Trained on your rules", icon: "book" },
      { label: "Books meetings", icon: "calendar" },
      { label: "Human handoff", icon: "handoff" },
    ],
    steps: [
      { title: "Pick the role", line: "Front desk, intake or support, with clear success criteria." },
      { title: "Train and wire", line: "Your offers, policies and voice, connected to your channels." },
      { title: "Supervise and improve", line: "We review real conversations and refine every month." },
    ],
    compareHook: {
      headline: "Who answers",
      emphasis: "after hours?",
      line: "Here is what an AI front desk can look like.",
    },
    compareCta: { label: "Book a call", href: "/contact" },
    compare: {
      url: "yourbusiness.com/chat",
      afterLabel: "After 30 days",
      label: "Example · AI front desk",
      score: { label: "Support score", before: 41, after: 95 },
      chart: {
        label: "Conversations handled",
        value: { before: 310, after: 1480 },
        trend: {
          before: [300, 320, 290, 310, 330, 300, 315, 295, 320, 305, 300, 310],
          after: [310, 420, 530, 640, 750, 860, 960, 1060, 1170, 1270, 1380, 1480],
        },
      },
      rings: [
        { label: "Answer rate", before: 52, after: 98 },
        { label: "Resolution", before: 38, after: 90 },
        { label: "Satisfaction", before: 61, after: 94 },
        { label: "Coverage", before: 33, after: 100 },
      ],
      rowsLabel: "Key numbers",
      rows: [
        { term: "After-hours replies", before: "0%", after: "100%" },
        { term: "First reply time", before: "6 hours", after: "8 sec" },
        { term: "Handed to a human", before: "100%", after: "24%" },
      ],
      footnote: FOOTNOTE,
    },
    faqs: [
      {
        q: "How is this different from AI automation?",
        a: "Automation removes steps in a workflow. An AI employee owns a whole role, with your business rules and clear handoffs.",
      },
      {
        q: "Will customers know they are talking to AI?",
        a: "We are transparent by default, with a clean path to a human whenever it is needed.",
      },
      {
        q: "Which plan includes it?",
        a: "AI employee builds are included on Scale. Growth clients can add scoped projects.",
      },
    ],
  },

  "custom-crm": {
    intro: "A CRM built around your real pipeline, so no lead slips through.",
    points: [
      { label: "Your real pipeline", icon: "kanban" },
      { label: "Clean contact data", icon: "contacts" },
      { label: "Built-in automations", icon: "bolt" },
      { label: "Role-based views", icon: "shield" },
    ],
    steps: [
      { title: "Map the process", line: "Sit with sales and ops to document how deals really move." },
      { title: "Build and connect", line: "Pipeline, views and integrations with your site, ads and inbox." },
      { title: "Train and tighten", line: "Hands-on training, then improvements from real use." },
    ],
    compareHook: {
      headline: "Are deals",
      emphasis: "slipping through?",
      line: "Here is what one clean pipeline can look like.",
    },
    compareCta: { label: "Book a call", href: "/contact" },
    compare: {
      url: "crm.yourbusiness.com",
      afterLabel: "After 60 days",
      label: "Example · Sales team CRM",
      score: { label: "CRM health", before: 36, after: 94 },
      chart: {
        label: "Deals tracked",
        value: { before: 74, after: 312 },
        trend: {
          before: [70, 78, 72, 75, 69, 77, 73, 76, 71, 74, 78, 74],
          after: [74, 96, 118, 140, 162, 184, 206, 228, 250, 272, 292, 312],
        },
      },
      rings: [
        { label: "Data quality", before: 41, after: 95 },
        { label: "Visibility", before: 28, after: 96 },
        { label: "Adoption", before: 45, after: 92 },
        { label: "Automation", before: 19, after: 90 },
      ],
      rowsLabel: "Key numbers",
      rows: [
        { term: "Leads lost in the inbox", before: "31%", after: "2%" },
        { term: "Time to log a deal", before: "12 min", after: "40 sec" },
        { term: "Follow-ups on time", before: "38%", after: "96%" },
      ],
      footnote: FOOTNOTE,
    },
    faqs: [
      {
        q: "Why not just configure HubSpot or Salesforce?",
        a: "Sometimes that is the right call. When your process is unusual, a focused build costs less than the workarounds.",
      },
      {
        q: "How long does a CRM build take?",
        a: "Most first versions land in weeks, because we scope to the pipeline you need now.",
      },
      {
        q: "Will my team actually use it?",
        a: "We build around how they already work, then train the people who will live in it.",
      },
    ],
  },
};
