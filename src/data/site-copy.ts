import { mediaUrl } from "@/lib/media";

export const brand = {
  name: "FullStack Studio Design",
  shortName: "FullStack Studio",
  email: "info@fullstackstudiodesign.com",
  hours: "Monday to Friday, 9:00 AM to 6:00 PM EST",
  location: "Serving US, Canada & beyond",
} as const;

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
] as const;

export const hero = {
  headlineStart: "Grow your business.",
  /** Static lead-in; the last word rotates */
  headlineBeforeWord: "We'll handle the",
  headlineRotations: [
    "tech",
    "website",
    "marketing",
    "design",
    "automation",
    "CRM",
    "sales funnel",
    "ads",
    "SEO",
    "billing",
    "reports",
    "hard part",
  ] as const,
  subheadline:
    "We design, build, and run the websites, ads, and automations that bring you customers.",
  /** Brighter closing line of the subheadline */
  subheadlineEmphasis: "One team, one monthly plan.",
  primaryCta: "Services",
  primaryHref: "/services",
  secondaryCta: "Contact",
  secondaryHref: "/contact",
  lead: {
    eyebrow: "Live chat",
    title: "Want an agent to reach out?",
    body: "Leave a few details. Someone from our team will contact you within one business day. No tickets, no black hole.",
    submit: "Have someone contact me",
    trust: "Real humans. Reply in 1 business day.",
    successTitle: "You're on our list.",
    successBody:
      "A teammate will reach out soon, usually within one business day.",
    chat: {
      statusOnline: "Online now",
      greeting:
        "Hey! I'm {agent} from the team. I'm here now and can get someone to reach out to you.",
      greetingWithCity:
        "Hey! I'm {agent} from the team. I can see you're in {city}.",
      greetingCityPitch:
        "We're actively taking on clients in {city} right now. I can get someone from our side on your case.",
      askName: "What's your name?",
      askEmail: "Nice to meet you, {name}. What's the best email to reach you?",
      askPhone:
        "Got a phone number we can use? Totally optional, you can skip.",
      askNote:
        "Last one. What should we talk about when we call? A sentence is enough.",
      closing:
        "Perfect. I've got your details. A teammate will reach out within one business day. You're not in a ticket queue.",
      schedulePrompt: "Want to pick a time yourself instead?",
      placeholderName: "Type your name…",
      placeholderEmail: "you@company.com",
      placeholderPhone: "Best number to reach you",
      placeholderNote: "Website, ads, CRM, whatever's on your mind…",
      next: "Next",
      send: "Send",
      skip: "Skip",
      skipPhoneLabel: "I'd rather skip the phone",
      skipNoteLabel: "Just have someone contact me",
    },
  },
} as const;

export const services = [
  {
    slug: "websites",
    title: "Websites that sell",
    shortLabel: "Websites",
    description:
      "Fast, conversion-focused sites designed and built in-house. Your hardest-working salesperson, live 24/7.",
    icon: "browser",
    category: "Build",
    page: {
      headline: "A website built to close,",
      headlineEmphasis: "not just look good",
      intro:
        "Most business sites explain. Ours sell. We design and build conversion-focused websites in-house. Clear offers, fast load, and paths that lead to booked calls and revenue.",
      body: [
        "A website is often the first salesperson a buyer meets. If it is slow, vague, or built around the wrong offer, every ad dollar and every referral arrives colder than it should.",
        "We start from your revenue goal, not from a template gallery. Information architecture, copy hierarchy, and design decisions all point at one job: make the next step obvious and easy.",
        "After launch we stay on the site. Monthly updates, performance checks, and conversion tweaks mean the site improves with your business instead of going stale in month two.",
      ],
      outcomes: [
        "A site that loads fast and reads clearly on every device",
        "Pages structured around your offer, not a generic template",
        "Conversion paths for inquiries, bookings, and sales",
        "Ongoing updates so the site stays sharp after launch",
      ],
      includes: [
        "Strategy and information architecture",
        "Custom design and front-end build",
        "Mobile-first performance and SEO basics",
        "Analytics and conversion tracking setup",
        "Copy collaboration on key conversion pages",
        "Monthly updates and maintenance on plan",
      ],
      howItWorks: [
        {
          title: "Map the offer",
          detail:
            "We clarify who you sell to, what they buy, and which pages have to do the heavy lifting.",
        },
        {
          title: "Design and build",
          detail:
            "Custom layout and front-end, optimized for speed, clarity, and mobile. No theme soup.",
        },
        {
          title: "Launch and iterate",
          detail:
            "Tracking goes live with the site. We adjust based on real behavior, not guesswork.",
        },
      ],
      faqs: [
        {
          q: "Do you rebuild from scratch or improve what we have?",
          a: "Both. Sometimes a focused redesign of key pages is enough. When the foundation is broken, we rebuild. We will tell you which path fits before you spend.",
        },
        {
          q: "Who writes the copy?",
          a: "We structure the pages and draft conversion copy with you. You bring the product truth; we shape it so visitors know what to do next.",
        },
      ],
      planNote:
        "Website updates and maintenance ship with every plan. Full redesigns and new builds are scoped into Growth and Scale.",
    },
  },
  {
    slug: "app-development",
    title: "Native app development",
    shortLabel: "App development",
    description:
      "iOS and Android apps built in-house. Product, design, and engineering that ship something your customers actually use.",
    icon: "device",
    category: "Build",
    page: {
      headline: "Native apps that",
      headlineEmphasis: "earn a place on the home screen",
      intro:
        "A useful app is a growth channel you own. We design and build native iOS and Android experiences that match your brand, your offer, and how your customers already buy.",
      body: [
        "Most business apps fail because they are a website stuffed into a wrapper, or a feature dump with no job to do. We start from the one workflow the app must make faster, clearer, or stickier.",
        "Design, product, and engineering sit on the same team. That keeps the first release focused, the UX native, and the roadmap tied to revenue instead of vanity feature lists.",
        "After launch we stay on the build. App Store and Play updates, crash monitoring, and iteration so the product improves with real usage instead of going stale after v1.",
      ],
      outcomes: [
        "Native iOS and Android apps that feel at home on device",
        "A clear product job, not a feature dump",
        "Store-ready builds with analytics and crash monitoring",
        "A roadmap that iterates from real usage after launch",
      ],
      includes: [
        "Product scoping and app information architecture",
        "UI/UX design for iOS and Android patterns",
        "Native or cross-platform engineering to fit the brief",
        "API and backend integration with your existing stack",
        "App Store and Google Play submission support",
        "Post-launch updates and iteration on plan",
      ],
      howItWorks: [
        {
          title: "Define the job",
          detail:
            "We lock the primary user job, success metrics, and what v1 must ship versus what can wait.",
        },
        {
          title: "Design and build",
          detail:
            "Native-feeling UI, solid engineering, and integrations with the systems you already run.",
        },
        {
          title: "Ship and iterate",
          detail:
            "Store launch, monitoring, and a monthly cadence of fixes and improvements from real usage.",
        },
      ],
      faqs: [
        {
          q: "Native or cross-platform?",
          a: "We choose based on the product. When performance, device APIs, or a polished native feel matter most, we go native. When speed to both stores matters more, a shared codebase can win. We will recommend which path fits before you spend.",
        },
        {
          q: "Do you handle App Store and Play submission?",
          a: "Yes. We prepare builds, assets, and listing copy, then guide you through review. You keep the developer accounts; we do the heavy lifting.",
        },
      ],
      planNote:
        "Native app builds are scoped as dedicated projects, most often on Growth and Scale, with ongoing updates available on plan.",
    },
  },
  {
    slug: "marketing",
    title: "Marketing that compounds",
    shortLabel: "Marketing & SEO",
    description:
      "SEO and managed campaigns that bring in qualified traffic month after month, not just while the ads run.",
    icon: "trend",
    category: "Grow",
    page: {
      headline: "Traffic that keeps working",
      headlineEmphasis: "after the ad stops",
      intro:
        "We run SEO and paid campaigns as one system. Search brings compounding organic demand; ads fill the gaps and test offers. You get weekly reporting on what actually moved.",
      body: [
        "Paid ads alone are a faucet. Turn them off and the leads stop. SEO alone can take months to pay off. Together they cover the short game and the long game.",
        "We do not optimize for vanity metrics. Traffic matters when it is qualified, attributable, and tied to inquiries or revenue. That is what shows up in your weekly report.",
        "Campaigns and organic work share the same offer logic as your site and funnels, so messaging stays consistent across every touchpoint.",
      ],
      outcomes: [
        "Qualified traffic from search and paid channels",
        "Local and on-page SEO that compounds over months",
        "Campaigns managed against real leads, not vanity metrics",
        "A clear weekly read on what earned your spend",
      ],
      includes: [
        "SEO audit, on-page, and local optimization",
        "Managed Google and Meta campaigns (by plan)",
        "Landing page recommendations tied to campaigns",
        "Keyword and competitor tracking",
        "Creative testing and budget pacing",
        "Weekly performance report",
      ],
      howItWorks: [
        {
          title: "Baseline the demand",
          detail:
            "Audit search presence, competitors, and where paid spend can produce leads quickly.",
        },
        {
          title: "Launch the mix",
          detail:
            "On-page and local SEO start compounding while campaigns fill the pipeline.",
        },
        {
          title: "Report and reallocate",
          detail:
            "Every week we show what worked, what did not, and where the next dollar goes.",
        },
      ],
      faqs: [
        {
          q: "How fast will SEO show results?",
          a: "Meaningful organic movement usually takes a few months. Paid campaigns can produce leads much sooner. We set expectations clearly in the first audit.",
        },
        {
          q: "Do you manage the ad budget?",
          a: "Yes on Growth and Scale. You fund the media spend; we manage targeting, creative tests, and pacing against lead quality.",
        },
      ],
      planNote:
        "Starter includes basic SEO and one managed campaign. Growth and Scale unlock the full SEO program plus Google and Meta ads management.",
    },
  },
  {
    slug: "sales-growth",
    title: "Sales growth",
    shortLabel: "Sales growth",
    description:
      "Funnels, follow-up sequences, and conversion tracking that turn visitors into booked revenue.",
    icon: "chart",
    category: "Grow",
    page: {
      headline: "From visitor to booked",
      headlineEmphasis: "revenue",
      intro:
        "Traffic without a sales system leaks money. We design funnels, follow-up sequences, and conversion tracking so every lead has a next step, and you can see what closed.",
      body: [
        "Most businesses lose revenue between the first click and the closed deal: unclear offers, slow follow-up, and no visibility into where leads stall.",
        "We treat sales growth as a system. Landing pages, sequences, and tracking are designed together so you always know which step is working and which one is leaking.",
        "When the funnel is clear, marketing spend gets more efficient and your team spends time on conversations that are ready to close.",
      ],
      outcomes: [
        "Funnels that match how your buyers actually decide",
        "Follow-up sequences that keep warm leads moving",
        "Tracking from click to booked call or closed deal",
        "Fewer dropped inquiries and stalled pipelines",
      ],
      includes: [
        "Funnel and offer mapping",
        "Landing pages and conversion paths",
        "Email or SMS follow-up sequences",
        "Conversion tracking and attribution",
        "Calendar and booking flow optimization",
        "Monthly optimization against the data",
      ],
      howItWorks: [
        {
          title: "Trace the path",
          detail:
            "We map every step from first visit to booked call or purchase and mark the drop-off points.",
        },
        {
          title: "Rebuild the weak links",
          detail:
            "New landing pages, clearer CTAs, and follow-up sequences close the gaps.",
        },
        {
          title: "Measure the close",
          detail:
            "Attribution and conversion tracking show what turned into revenue, not just clicks.",
        },
      ],
      faqs: [
        {
          q: "Do we need a big sales team for this to work?",
          a: "No. Solo operators and small teams often see the biggest lift because every lead matters more when capacity is limited.",
        },
        {
          q: "Can this connect to our existing CRM?",
          a: "Yes. Sequences and tracking can feed the tools you already use, or we can pair this with a custom CRM on Scale.",
        },
      ],
      planNote:
        "Landing pages and conversion tracking land in Growth. Full sales funnel design and optimization is included on Scale.",
    },
  },
  {
    slug: "ai-automation",
    title: "AI automation",
    shortLabel: "AI automation",
    description:
      "Chatbots, lead qualification, and workflow automation that handle the busywork while your team closes.",
    icon: "robot",
    category: "Automate",
    page: {
      headline: "Automate the busywork,",
      headlineEmphasis: "keep the close",
      intro:
        "AI should free your team to sell, not create another tool to babysit. We build chatbots, lead qualification, and workflow automation that fit how you already work.",
      body: [
        "Automation fails when it is bolted on for novelty. It works when it removes real friction: repeated questions, manual data entry, and leads that sit untouched overnight.",
        "We start with your process. Then we automate the steps that waste time and leave the judgment calls, like pricing nuance and relationship closes, with your people.",
        "Every automation has a clear handoff. When a lead is ready for a human, the right person gets the context they need without digging through threads.",
      ],
      outcomes: [
        "Leads qualified before they hit your calendar",
        "Chat and intake that answer the common questions",
        "Workflows that move data without manual copy-paste",
        "Hours back every week for closing and delivery",
      ],
      includes: [
        "Automation audit of your current process",
        "Chatbot and lead-qualification flows",
        "Workflow automation across your tools",
        "Handoff rules so humans get the right leads",
        "Safeguards and review points for edge cases",
        "Iteration based on real conversation data",
      ],
      howItWorks: [
        {
          title: "Find the drag",
          detail:
            "We list the repetitive tasks and response delays that cost you hours or missed leads.",
        },
        {
          title: "Build the flows",
          detail:
            "Chat, qualification, and workflow automation go live with clear ownership and fallbacks.",
        },
        {
          title: "Tune from reality",
          detail:
            "Conversation logs and outcomes tell us what to refine each month.",
        },
      ],
      faqs: [
        {
          q: "Will this replace our team?",
          a: "No. It removes busywork so your team can sell and deliver. Humans stay in the loop for anything that needs judgment.",
        },
        {
          q: "What tools do you automate with?",
          a: "We meet you where you already work. Site chat, CRM, email, calendars, and common ops tools. We recommend stack changes only when they clearly help.",
        },
      ],
      planNote:
        "AI automation builds are included on the Scale plan. Growth clients can add scoped automation projects as needed.",
    },
  },
  {
    slug: "ai-employees",
    title: "AI employee generation",
    shortLabel: "AI employees",
    description:
      "Custom AI teammates trained on your business. They handle intake, support, and ops work so your humans stay on the close.",
    icon: "users",
    category: "Automate",
    page: {
      headline: "AI teammates trained",
      headlineEmphasis: "on how you work",
      intro:
        "An AI employee is not a generic chatbot. We build role-specific agents with your voice, your rules, and clear handoffs so they can take real work off your team's plate.",
      body: [
        "Generic AI tools dump answers into a chat window and leave your team to clean up. Purpose-built AI employees own a role: intake, first-line support, scheduling, research, or internal ops.",
        "We train each agent on your offers, policies, and tone, then wire it into the channels and tools you already use. When judgment is needed, a human gets the full context.",
        "Every AI employee ships with monitoring and a refinement loop. Conversation quality, escalation rate, and outcomes get reviewed so the agent gets sharper each month.",
      ],
      outcomes: [
        "Role-specific AI agents that handle real workload",
        "Trained on your offers, policies, and brand voice",
        "Clear handoffs when a human needs to take over",
        "Measurable hours back and faster response times",
      ],
      includes: [
        "Role definition and success criteria for each AI employee",
        "Knowledge base and tone training from your materials",
        "Channel setup (site, inbox, Slack, or ops tools)",
        "Guardrails, escalation rules, and human handoffs",
        "Monitoring dashboard for quality and outcomes",
        "Monthly refinement from real conversation data",
      ],
      howItWorks: [
        {
          title: "Pick the role",
          detail:
            "We choose one high-friction job where an AI teammate can own the first pass without risking the close.",
        },
        {
          title: "Train and wire",
          detail:
            "Knowledge, tone, tools, and escalation rules go live with monitoring from day one.",
        },
        {
          title: "Supervise and improve",
          detail:
            "We review outcomes monthly, tighten prompts and policies, and expand the role only when quality holds.",
        },
      ],
      faqs: [
        {
          q: "How is this different from AI automation?",
          a: "Automation removes repetitive steps in a workflow. An AI employee owns a role end to end, with judgment-style responses, memory of your business rules, and a clear place in your org chart of work.",
        },
        {
          q: "Will customers know they are talking to AI?",
          a: "We are transparent by default and match the disclosure style you want. The goal is useful, accurate help with a clean path to a human, not a trick.",
        },
      ],
      planNote:
        "AI employee builds are included on the Scale plan. Growth clients can add scoped agent projects as needed.",
    },
  },
  {
    slug: "custom-crm",
    title: "Custom CRM",
    shortLabel: "Custom CRM",
    description:
      "Pipeline and operations tooling built around how your business actually runs, not the other way around.",
    icon: "database",
    category: "Automate",
    page: {
      headline: "A CRM that matches",
      headlineEmphasis: "how you sell",
      intro:
        "Off-the-shelf CRMs force your process into their boxes. We build pipeline and operations tooling around how your team actually sells, delivers, and reports.",
      body: [
        "If your team lives in spreadsheets, side chats, and a half-configured CRM, pipeline truth is always somewhere else. That slows follow-up and hides forecast reality.",
        "A custom CRM is not about more fields. It is about stages, ownership, and reporting that match how you already win work, so people actually use it.",
        "We integrate the site, ads, and inbox so leads land in the right place with context, and leadership can see the pipeline without chasing updates.",
      ],
      outcomes: [
        "A pipeline that mirrors your real stages",
        "Less spreadsheet chaos and missed follow-ups",
        "Reporting your team will actually open",
        "Tools that fit your workflow instead of fighting it",
      ],
      includes: [
        "Process mapping with your sales and ops leads",
        "Custom pipeline and contact workflows",
        "Integrations with your site, ads, and inbox",
        "Role-based views for sales, ops, and leadership",
        "Training for the people who will live in it",
        "Iteration after go-live based on real use",
      ],
      howItWorks: [
        {
          title: "Document the real process",
          detail:
            "We sit with sales and ops to capture stages, handoffs, and the data you actually need.",
        },
        {
          title: "Build and connect",
          detail:
            "Pipeline, contacts, and integrations go live against your site and marketing systems.",
        },
        {
          title: "Train and tighten",
          detail:
            "Your team adopts the tool, then we refine stages and reporting from live usage.",
        },
      ],
      faqs: [
        {
          q: "Why not just configure HubSpot or Salesforce?",
          a: "Sometimes that is the right answer. When your process is unusual or the off-the-shelf path costs more in workarounds than a focused build, custom wins. We will say which side you are on.",
        },
        {
          q: "How long does a CRM build take?",
          a: "Most first versions land in weeks, not quarters, because we scope to the pipeline you need now and expand from there.",
        },
      ],
      planNote:
        "Custom CRM development is included on the Scale plan, with a dedicated account manager for rollout.",
    },
  },
] as const;

export type Service = (typeof services)[number];
export type ServiceSlug = Service["slug"];

export function getService(slug: string): Service | undefined {
  return services.find((s) => s.slug === slug);
}

/** Free website audit, right under the hero. The report card is an illustrative sample. */
export const audit = {
  headline: "Is your website losing you",
  headlineEmphasis: "customers?",
  badge: "Free audit",
  intro:
    "Find out in one free audit: your score, your SEO, and where you rank on Google.",
  cta: "Get my free audit",
  ctaHref: "/contact",
  ctaNote: "No cost. No obligation.",
  toolsLabel: "Audited with",
  tools: [
    { name: "Ahrefs", logo: mediaUrl("/images/brands/ahrefs-white.png"), width: 823, height: 231, displayHeight: 30 },
    { name: "Semrush", logo: mediaUrl("/images/brands/semrush-white.svg"), width: 195, height: 26, displayHeight: 22 },
  ],
  sample: {
    label: "Example audit",
    business: "Local roofing company",
    before: "Before",
    after: "After 90 days",
    scoreLabel: "Website score",
    score: { before: 42, after: 93 },
    metrics: [
      { label: "Page speed", before: 38, after: 96 },
      { label: "SEO", before: 54, after: 98 },
      { label: "Mobile", before: 61, after: 97 },
      { label: "Accessibility", before: 70, after: 95 },
    ],
    keywordsLabel: "Google ranking",
    keywords: [
      { term: "roof repair near me", before: "Not ranked", after: "#3" },
      { term: "roofing company in town", before: "#41", after: "#2" },
      { term: "emergency roof leak", before: "#67", after: "#5" },
    ],
    trafficLabel: "Monthly visits from Google",
    traffic: { before: 310, after: 2140 },
    /** Last 12 months of Google visits, drawn as the chart. */
    trafficTrend: {
      before: [295, 310, 288, 302, 315, 298, 306, 292, 318, 300, 296, 310],
      after: [310, 380, 470, 590, 720, 860, 1020, 1210, 1430, 1650, 1900, 2140],
    },
    url: "yourwebsite.com",
    footnote: "Illustrative example. Your audit uses your real numbers.",
  },
} as const;

/** Homepage platform spotlights, right under the hero. Image side alternates. */
export const platforms = [
  {
    id: "google-ads",
    eyebrow: "Google Ads",
    logo: mediaUrl("/images/brands/google.svg"),
    image: mediaUrl("/images/crew/fox-tablet.webp"),
    imageAlt: "Fox mascot presenting a Google Analytics report on a tablet",
    /** Short clip that replaces the still; 544x544 on white. */
    video: mediaUrl("/videos/fox-tablet.mp4?v=2"),
    videoPoster: mediaUrl("/images/crew/fox-tablet-poster.jpg?v=2"),
    accent: "#4285F4",
    headline: "Show up the moment",
    headlineEmphasis: "they\u00A0search",
    intro: "Campaigns built around the searches that turn into customers.",
    items: ["Search ads", "Local Services Ads", "Performance Max", "Shopping and YouTube"],
    cta: "Get a Google Ads plan",
    ctaHref: "/contact",
    secondaryCta: "Marketing services",
    secondaryHref: "/services/marketing",
  },
  {
    id: "meta-ads",
    eyebrow: "Meta Ads",
    logo: mediaUrl("/images/brands/meta.svg"),
    image: mediaUrl("/images/crew/owl-phone.webp"),
    imageAlt: "Owl mascot scrolling on a phone",
    /** Short clip that replaces the still; 544x544 on white. */
    video: mediaUrl("/videos/owl-phone.mp4?v=2"),
    videoPoster: mediaUrl("/images/crew/owl-phone-poster.jpg?v=2"),
    accent: "#0866FF",
    headline: "Reach them",
    headlineEmphasis: "where they\u00A0scroll",
    intro: "Facebook and Instagram ads that turn scrollers into leads.",
    items: ["Lead ads", "Reels and Stories", "Retargeting", "Lookalike audiences"],
    cta: "Get a Meta Ads plan",
    ctaHref: "/contact",
    secondaryCta: "Marketing services",
    secondaryHref: "/services/marketing",
  },
  {
    id: "custom-websites",
    eyebrow: "Custom websites",
    logo: null,
    image: mediaUrl("/images/crew/otter-desk.webp"),
    imageAlt: "Otter mascot thinking at a desk with code on a laptop",
    /** Short loop that replaces the still; 544x544 on white. */
    video: mediaUrl("/videos/otter-desk.mp4?v=2"),
    videoPoster: mediaUrl("/images/crew/otter-desk-poster.jpg?v=2"),
    accent: "#2E7D32",
    headline: "Custom\u00A0built",
    headlineEmphasis: "to\u00A0convert",
    intro: "Designed and coded from scratch to load fast and turn visits into bookings.",
    items: ["Custom design", "Fast loading", "SEO ready", "Hosting and care"],
    cta: "Start your website",
    ctaHref: "/contact",
    secondaryCta: "Website services",
    secondaryHref: "/services/websites",
  },
  {
    id: "hubspot",
    eyebrow: "HubSpot",
    logo: mediaUrl("/images/brands/hubspot.svg"),
    image: mediaUrl("/images/crew/panda-phone.webp"),
    imageAlt: "Red panda mascot with headphones on, holding a phone",
    /** Short clip that replaces the still; 544x544 on white. */
    video: mediaUrl("/videos/panda-phone.mp4"),
    videoPoster: mediaUrl("/images/crew/panda-phone-poster.jpg"),
    accent: "#FF7A59",
    headline: "HubSpot,",
    headlineEmphasis: "set up to\u00A0sell",
    intro: "Set up so every lead gets followed up and every deal gets tracked.",
    items: ["Setup and migration", "Pipelines", "Workflows", "Reporting"],
    cta: "Get HubSpot set up",
    ctaHref: "/contact",
    secondaryCta: "Sales growth",
    secondaryHref: "/services/sales-growth",
  },
] as const;

/**
 * Homepage (and websites service page) concept gallery. These are style
 * references, not client work. Media lives in `public/` so the previews do
 * not depend on third-party URLs that 404.
 */
export const interactiveFilters = [
  { id: "all", label: "All" },
  { id: "travel", label: "Travel" },
  { id: "food", label: "Food" },
  { id: "tech", label: "Tech" },
  { id: "retail", label: "Retail" },
  { id: "luxury", label: "Luxury" },
] as const;

export type InteractiveFilterId = (typeof interactiveFilters)[number]["id"];

export const interactiveShowcase = {
  id: "interactive-websites",
  eyebrow: "Motion & 3D",
  headline: "Interactive sites",
  headlineEmphasis: "we can build",
  intro:
    "Cinematic scroll, 3D tours, and product motion. The kind of website that makes a brand feel alive.",
  note: "Style concepts. Illustrative examples of interactive sites we can design and build. Not past client projects.",
  sourceLabel: "MotionSites.ai",
  sourceHref: "https://motionsites.ai/",
  cta: "Want a site like this? Book a call",
  ctaHref: "/contact",
  secondaryCta: "Website services",
  secondaryHref: "/services/websites",
  examples: [
    {
      id: "deepfrost",
      name: "Deepfrost",
      filter: "travel",
      category: "Hospitality & travel",
      style: "Atmospheric hero with cinematic scroll and dark-mode typography.",
      video: "/videos/showcase/deepfrost.mp4",
      poster: "/images/showcase/deepfrost.jpg",
      reference: "https://motionsites.ai/design/cabin-tour",
    },
    {
      id: "bakery-tour",
      name: "Bakery Tour",
      filter: "food",
      category: "Food & interactive 3D",
      style: "Interactive 3D architectural tour with lighting and room-by-room exploration.",
      video: "/videos/showcase/bakery-tour.mp4",
      poster: "/images/showcase/bakery-tour.jpg",
      reference: "https://motionsites.ai/design/bakery-tour",
    },
    {
      id: "synapticforge",
      name: "SynapticForge",
      filter: "tech",
      category: "AI & tech",
      style: "Clean 3D motion hero with sculptural product storytelling.",
      video: "/videos/showcase/synapticforge.mp4",
      poster: "/images/showcase/synapticforge.jpg",
      reference: "https://motionsites.ai/design/synapticforge",
    },
    {
      id: "kicklab",
      name: "Kicklab",
      filter: "retail",
      category: "Ecommerce & retail",
      style: "Interactive colorway selector and high-energy product showcase.",
      video: "/videos/showcase/kicklab.mp4",
      poster: "/images/showcase/kicklab.jpg",
      reference: "https://motionsites.ai/design/sneaker-colourway-selector",
    },
    {
      id: "yacht-charter",
      name: "Yacht Charter",
      filter: "luxury",
      category: "Luxury",
      style: "Cinematic scroll-driven camera flythrough for high-ticket bookings.",
      video: "/videos/showcase/yacht-charter.mp4",
      poster: "/images/showcase/yacht-charter.jpg",
      reference: "https://motionsites.ai/design/yacht-charter",
    },
    {
      id: "emberbun",
      name: "Emberbun",
      filter: "food",
      category: "Restaurant",
      style: "Bold editorial typography paired with high-contrast food motion.",
      video: "/videos/showcase/emberbun.mp4",
      poster: "/images/showcase/emberbun.jpg",
      reference: "https://motionsites.ai/design/burger-stack",
    },
  ],
} as const;

export const audience = {
  headline: "Who this is",
  headlineEmphasis: "for",
  intro: "You already sell. You want more of the right\u00A0customers.",
  fits: [
    {
      label: "You run",
      title: "A service business",
      icon: "business",
      detail: "Contractors, clinics, agencies, and local brands.",
    },
    {
      label: "You want",
      title: "One team, not vendors",
      icon: "team",
      detail: "Site, marketing, sales, and automation in one place.",
    },
    {
      label: "You expect",
      title: "Weekly proof",
      icon: "report",
      detail: "A clear report on what your money earned.",
    },
  ],
} as const;

export const processSection = {
  headline: "How working with us",
  headlineEmphasis: "feels",
  intro: "Live in a month, measured every week.",
} as const;

/** Client app showcase on the homepage. Screens are 705x1440 iPhone mockups on transparent. */
export const clientApp = {
  badge: "Included on every plan",
  headline: "Your whole project,",
  headlineEmphasis: "in one app",
  intro: "Projects, support, meetings, and payments in your pocket.",
  platforms: ["iPhone app", "Web portal"],
  /** Fan order, left to right; the middle one is the hero screen. */
  screens: [
    {
      id: "support",
      label: "Support",
      detail: "Ask for a change. We reply within one business day.",
      src: mediaUrl("/images/app/support.webp"),
      alt: "Support screen with open tickets",
    },
    {
      id: "projects",
      label: "Projects",
      detail: "Live progress, tasks, and contracts.",
      src: mediaUrl("/images/app/project.webp"),
      alt: "Project screen at 29% done with tasks by status",
    },
    {
      id: "home",
      label: "Home",
      detail: "Everything that needs you, the moment you sign in.",
      src: mediaUrl("/images/app/home.webp"),
      alt: "App home screen showing two things that need the client",
    },
    {
      id: "payments",
      label: "Payments",
      detail: "Pay invoices in a tap and download any PDF.",
      src: mediaUrl("/images/app/payments.webp"),
      alt: "Payments screen with the amount due",
    },
    {
      id: "meetings",
      label: "Meetings",
      detail: "Suggest times. We send a Google Meet invite.",
      src: mediaUrl("/images/app/meeting.webp"),
      alt: "Request a meeting form",
    },
  ],
} as const;

export const process = [
  {
    title: "Audit",
    timing: "Week 1",
    icon: "audit",
    description: "We find where your site, ads, and follow-up leak revenue.",
  },
  {
    title: "Launch",
    timing: "Month 1",
    icon: "launch",
    description: "Fixes, campaigns, and tracking go live in the first month.",
  },
  {
    title: "Grow",
    timing: "Ongoing",
    icon: "grow",
    description: "We test, adjust, and report what it earned, every week.",
  },
] as const;

export const weeklyReport = {
  headline: "Every week you see",
  headlineEmphasis: "what your money earned",
  intro: "Plain language, the numbers that matter, and the next moves.",
  items: [
    {
      title: "Traffic and lead quality",
      detail: "Where visitors came from and which ones became inquiries.",
    },
    {
      title: "Campaign and SEO movement",
      detail: "What spend and SEO moved, and what changes next.",
    },
    {
      title: "Conversion and pipeline",
      detail: "Form fills, booked calls, and where leads stalled.",
    },
    {
      title: "Actions for the coming week",
      detail: "What we ship next. No vague promises.",
    },
  ],
  /** Sample report card beside the headline. Illustrative numbers. */
  card: {
    title: "Weekly report",
    when: "Mon 9:00",
    metric: "Qualified leads",
    value: 42,
    delta: "+18%",
    /** Leads per week, oldest first; the last bar is this week. */
    bars: [18, 22, 20, 27, 25, 31, 36, 42],
    rows: [
      { label: "Cost per lead", value: "$38", delta: "-12%" },
      { label: "Booked calls", value: "11", delta: "+4" },
    ],
    next: "Next: shift budget to the top 3 search terms.",
    footnote: "Illustrative numbers.",
  },
} as const;

export const plans = [
  {
    id: "starter",
    name: "Starter",
    price: "$999",
    period: "/month",
    tagline: "For businesses getting serious about being found online.",
    features: [
      "Basic SEO, on-page and local",
      "One managed marketing campaign",
      "Weekly performance report",
      "Website updates and maintenance",
      "Email support",
    ],
    highlighted: false,
  },
  {
    id: "growth",
    name: "Growth",
    price: "$1,500",
    period: "/month",
    tagline: "For businesses ready to outpace their competition.",
    features: [
      "Everything in Starter",
      "Full SEO program",
      "Google and Meta ads management",
      "Landing pages and conversion tracking",
      "Monthly strategy call",
    ],
    highlighted: true,
  },
  {
    id: "scale",
    name: "Scale",
    price: "$2,500",
    period: "/month",
    tagline: "For businesses building a full growth engine.",
    features: [
      "Everything in Growth",
      "AI automation and AI employee builds",
      "Custom CRM and native app projects",
      "Sales funnel design and optimization",
      "Dedicated account manager",
    ],
    highlighted: false,
  },
] as const;

export const proofCapsules = [
  { text: "200+ projects", fill: "mint" },
  { text: "98% happy clients", fill: "neon" },
  { text: "3x average ROI", fill: "mint" },
] as const;

export const testimonialsSection = {
  headline: "Operators who stopped",
  headlineEmphasis: "guessing",
  intro: "What owners say after a few months of weekly reports.",
} as const;

export const testimonials = [
  {
    quote:
      "They rebuilt our site and launch funnel in eight weeks. Our last shop quoted six months. Qualified inquiries tripled in the first quarter, and we finally know which pages earn the spend.",
    author: "Sarah Mitchell",
    role: "CEO, Harborline Logistics",
    result: "3× qualified inquiries",
    avatar: mediaUrl("/images/testimonials/sarah-mitchell.webp"),
  },
  {
    quote:
      "The weekly reports alone changed how we run the business. For the first time we see which campaigns produce booked jobs, not vanity clicks, and what to cut next Monday.",
    author: "Marcus Delgado",
    role: "Owner, Delgado & Sons",
    result: "Clear cost-per-lead every week",
    avatar: mediaUrl("/images/testimonials/marcus-delgado.webp"),
  },
  {
    quote:
      "We dropped the web shop, ads freelancer, and half-configured CRM. One team, one plan, and the pipeline finally matches how we sell. Follow-up stopped falling through the cracks.",
    author: "Priya Nair",
    role: "Founder, Northline Wellness",
    result: "One growth stack, zero vendor hand-offs",
    avatar: mediaUrl("/images/testimonials/priya-nair.webp"),
  },
  {
    quote:
      "Our old site looked fine and converted almost nothing. After the rebuild and tracking cleanup, booked consults jumped and we stopped guessing which landing pages deserved the budget.",
    author: "James Okonkwo",
    role: "Managing Partner, Okonkwo Law",
    result: "Booked consults up sharply",
    avatar: mediaUrl("/images/testimonials/james-okonkwo.webp"),
  },
  {
    quote:
      "They connected our ads, CRM, and follow-up so the sales team finally gets warm leads the same day. Pipeline is cleaner, and Monday meetings start with numbers instead of opinions.",
    author: "Elena Vargas",
    role: "VP Growth, Rivermark Homes",
    result: "Same-day warm lead handoff",
    avatar: mediaUrl("/images/testimonials/elena-vargas.webp"),
  },
  {
    quote:
      "We needed SEO that actually tied to revenue. Within a quarter the priority pages were ranking, and the weekly report showed which keywords turned into real inquiries.",
    author: "Daniel Cho",
    role: "Owner, Cho Dental Group",
    result: "SEO tied to real inquiries",
    avatar: mediaUrl("/images/testimonials/daniel-cho.webp"),
  },
  {
    quote:
      "Campaign spend used to feel like a black hole. Now every dollar is tagged to a form fill or booked call, and we know what to scale before the week is over.",
    author: "Amanda Reyes",
    role: "Marketing Director, BrightPath",
    result: "Spend tied to booked calls",
    avatar: mediaUrl("/images/testimonials/amanda-reyes.webp"),
  },
  {
    quote:
      "They shipped fast without the agency theater. Site fixes, ads, and reporting went live in the first month, and we still get a clear action list every single week.",
    author: "Tom Brennan",
    role: "Founder, Brennan Supply Co.",
    result: "Live in month one, report every week",
    avatar: mediaUrl("/images/testimonials/tom-brennan.webp"),
  },
] as const;

export const faq = [
  {
    q: "What happens in the first 30 days?",
    a: "Week one is the audit: site, traffic, and sales path. Then we ship the highest-leverage fixes, get tracking live, and start your weekly report cadence before the month is out.",
  },
  {
    q: "Do I need all seven services?",
    a: "No. Plans bundle the work that fits your stage. Starter focuses on SEO, one campaign, and site care. Growth and Scale add deeper marketing, funnels, apps, AI employees, automation, and CRM as you need them.",
  },
  {
    q: "Is media spend included in the monthly fee?",
    a: "No. The plan covers strategy, build, and management. Ad platforms bill media spend separately so you keep full visibility on what you are buying.",
  },
  {
    q: "Will this work if we already have a website?",
    a: "Yes. Most clients come in with an existing site. We keep what converts, fix what leaks, and rebuild only when the foundation is holding growth back. You will know which path we recommend before you spend.",
  },
  {
    q: "Can I pay once for a website or app instead?",
    a: "Yes. We also build websites and apps as one-time projects. You get a fixed quote before any work starts, and you can move to a monthly plan after launch if you want us to keep improving it.",
  },
  {
    q: "Can we start on Starter and upgrade later?",
    a: "Yes. Most clients begin where the gaps are loudest and move up when the foundation is working and they want more channels or automation.",
  },
  {
    q: "Who do we talk to week to week?",
    a: "You have a direct channel with the team doing the work. Scale adds a dedicated account manager. You are never stuck in a ticket queue guessing who owns the next step.",
  },
  {
    q: "How long is the commitment?",
    a: "Growth work compounds. We recommend staying long enough to see the system work, especially SEO, but we will outline expectations clearly on the first call so there are no surprises.",
  },
  {
    q: "What do I need to provide to get started?",
    a: "Access to your site, analytics, and ad accounts (if you have them), plus a short walkthrough of how you currently sell. We handle the rest and keep asks tight so you are not buried in homework.",
  },
] as const;

export const closing = {
  lineStart: "Less guesswork,",
  lineEmphasis: "more growth",
  /** One short line under the headline. */
  line: "One call, then a clear plan.",
  cta: "Book a call",
  secondaryCta: "See pricing",
  secondaryHref: "/pricing",
} as const;

export const contact = {
  headlineStart: "Tell us where you want to be in",
  headlineEmphasis: "90 days",
  body: "Book a call or send a few details. We'll come back within one business day with an honest read on how we can help.",
  bookingPrompt: "Prefer to talk live?",
  bookingBody: "Pick a time that works. We'll walk through goals, fit, and next steps.",
  bookingLabel: "Book an appointment",
  formDivider: "Or send a message",
} as const;

export const footer = {
  columns: [
    {
      label: "Services",
      links: [
        { href: "/services/websites", label: "Websites" },
        { href: "/services/app-development", label: "App development" },
        { href: "/services/marketing", label: "Marketing & SEO" },
        { href: "/services/sales-growth", label: "Sales growth" },
        { href: "/services/ai-automation", label: "AI automation" },
        { href: "/services/ai-employees", label: "AI employees" },
        { href: "/services/custom-crm", label: "Custom CRM" },
      ],
    },
    {
      label: "Plans",
      links: [
        { href: "/pricing#starter", label: "Starter" },
        { href: "/pricing#growth", label: "Growth" },
        { href: "/pricing#scale", label: "Scale" },
        { href: "/pricing#projects", label: "One-time projects" },
      ],
    },
    {
      label: "Company",
      links: [
        { href: "/services", label: "All services" },
        { href: "/#interactive-websites", label: "Interactive sites" },
        { href: "/pricing", label: "Pricing" },
        { href: "/faq", label: "FAQ" },
        { href: "/blog", label: "Blog" },
        { href: "/contact", label: "Contact" },
      ],
    },
  ],
} as const;
