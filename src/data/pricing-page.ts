import type { plans } from "@/data/site-copy";

/** Copy for /pricing. Monthly plan names, prices and features live in site-copy (`plans`). */

export const pricingHero = {
  headline: "Pay monthly.",
  emphasis: "Or pay once.",
  sub: "Grow on a flat monthly plan, or have us build your website or app for one fixed price.",
  tabs: [
    { label: "Monthly plans", href: "#plans" },
    { label: "One-time projects", href: "#projects" },
  ],
  note: "No hourly billing, no surprise invoices. Upgrade any time.",
} as const;

export type PlanId = (typeof plans)[number]["id"];

export const pricingCompare = {
  headline: "What is in",
  emphasis: "each plan",
} as const;

export type ProjectArt = "landing" | "site" | "store" | "app";

export type ProjectPackage = {
  id: string;
  name: string;
  line: string;
  art: ProjectArt;
  /** Leave null until the studio sets a price: the card then offers a fixed quote. */
  price: string | null;
  includes: readonly string[];
};

export const projectsSection = {
  headline: "Built once.",
  emphasis: "Paid once.",
  intro: "Pick what you need built. We agree the scope and the price before we start.",
  quoteLabel: "Fixed quote",
  quoteNote: "after a short call",
  priceNote: "one-time",
  cta: "Get a quote",
} as const;

export const projectPackages: readonly ProjectPackage[] = [
  {
    id: "landing-page",
    name: "Landing page",
    line: "One focused page for an offer, an ad campaign, or a launch.",
    art: "landing",
    price: null,
    includes: ["One custom page", "Copy written with you", "Lead form or booking link", "Conversion tracking"],
  },
  {
    id: "business-website",
    name: "Business website",
    line: "A full site for your services, designed from scratch.",
    art: "site",
    price: null,
    includes: ["Custom design, every page", "Mobile-first build", "SEO foundations", "Analytics and tracking"],
  },
  {
    id: "online-store",
    name: "Online store",
    line: "A shop that makes buying easy, on any screen.",
    art: "store",
    price: null,
    includes: ["Custom storefront design", "Product and category pages", "Checkout and payments", "Sales tracking"],
  },
  {
    id: "mobile-app",
    name: "Mobile app",
    line: "An iPhone and Android app built around one job your customers need done.",
    art: "app",
    price: null,
    includes: ["iOS and Android", "Product design", "Connected to your systems", "App Store and Play submission"],
  },
];

export const projectSteps = [
  { title: "Tell us the goal", line: "A short call about what you need and who it is for." },
  { title: "Get a fixed quote", line: "Scope and price in writing before any work starts." },
  { title: "We build and launch", line: "Design, build, testing, and launch by one team." },
] as const;

export const pricingFit = {
  headline: "Which one",
  emphasis: "fits you?",
  options: [
    {
      title: "Pay monthly",
      line: "You want more customers every month.",
      points: [
        "You need SEO, ads, or follow-up running all the time",
        "You want a report every week on what it earned",
        "You want your site updated and maintained for you",
      ],
      cta: { label: "See monthly plans", href: "#plans" },
    },
    {
      title: "Pay once",
      line: "You need something built.",
      points: [
        "You need a new website, store, or app",
        "You already have someone doing your marketing",
        "You want one price for one finished project",
      ],
      cta: { label: "See one-time projects", href: "#projects" },
    },
  ],
} as const;
