import type { CrewId } from "@/data/crew";
import type { ServiceSlug } from "@/data/site-copy";

/**
 * Copy for the /services index. Kept short on purpose: one sentence per
 * section, one line per card. Service names, icons and categories come from
 * `services` in site-copy; mascots, accents and logos from service-crew.
 */

export const servicesHero = {
  headline: "Seven services.",
  emphasis: "One crew.",
  sub: "Build, grow and automate your business with one team and one monthly plan.",
  primary: { label: "Book a call", href: "/contact" },
  secondary: { label: "See pricing", href: "/#pricing" },
} as const;

/** The crew standing in the hero. Hovering one shows what it runs. */
export const heroCrew: readonly { id: CrewId; label: string; slug: ServiceSlug }[] = [
  { id: "fox", label: "Marketing & SEO", slug: "marketing" },
  { id: "owl", label: "Social ads", slug: "marketing" },
  { id: "otter", label: "Websites & apps", slug: "websites" },
  { id: "panda", label: "Sales & CRM", slug: "sales-growth" },
];

export const servicesGrid = {
  headline: "Pick where to",
  emphasis: "start",
  intro: "Every service runs on the same team and the same weekly report.",
  /** The eighth tile, so seven cards close the grid. */
  tile: {
    headline: "Stack them.",
    emphasis: "One plan.",
    line: "Mix any services on one monthly plan.",
    cta: { label: "See pricing", href: "/#pricing" },
  },
} as const;

/** One line per card. The full descriptions live on each service page. */
export const serviceOneLiners: Record<ServiceSlug, string> = {
  websites: "Fast sites built to turn visits into sales.",
  "app-development": "iOS and Android apps your customers keep using.",
  marketing: "SEO and ads that bring qualified traffic every month.",
  "sales-growth": "Funnels and follow-up that turn leads into revenue.",
  "ai-automation": "Chatbots and workflows that handle the busywork.",
  "ai-employees": "AI teammates for intake, support and ops.",
  "custom-crm": "A pipeline built around how you actually sell.",
};

export const servicesPillars = {
  headline: "Build. Grow.",
  emphasis: "Automate.",
  intro: "Three jobs, one crew that hands nothing off.",
  items: [
    { title: "Build", line: "Sites and apps that sell, not just decorate." },
    { title: "Grow", line: "Traffic and funnels aimed at booked revenue." },
    { title: "Automate", line: "AI and CRM that take the busywork off your desk." },
  ],
} as const;

export const servicesClosing = {
  headline: "Not sure where to",
  emphasis: "start?",
  line: "Book a call and we will tell you which service pays off first.",
  primary: { label: "Book a call", href: "/contact" },
  secondary: { label: "See pricing", href: "/#pricing" },
} as const;
