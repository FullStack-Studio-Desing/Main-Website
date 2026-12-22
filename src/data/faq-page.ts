import { faq, services } from "@/data/site-copy";
import { servicePages } from "@/data/service-pages";

/** /faq groups the homepage questions by topic, then adds each service's own questions. */
export type FaqGroup = {
  id: string;
  label: string;
  items: readonly { q: string; a: string }[];
  /** Page with more detail on this topic. */
  link?: { label: string; href: string };
};

type FaqQuestion = (typeof faq)[number]["q"];

/** Which topic each homepage question belongs to. A new question fails the type check until it is placed. */
const topicOf: Record<FaqQuestion, "start" | "plans" | "working"> = {
  "What happens in the first 30 days?": "start",
  "What do I need to provide to get started?": "start",
  "Will this work if we already have a website?": "start",
  "Do I need all seven services?": "plans",
  "Is media spend included in the monthly fee?": "plans",
  "Can I pay once for a website or app instead?": "plans",
  "Can we start on Starter and upgrade later?": "plans",
  "How long is the commitment?": "working",
  "Who do we talk to week to week?": "working",
};

const topic = (id: "start" | "plans" | "working") => faq.filter((item) => topicOf[item.q] === id);

export const faqGroups: readonly FaqGroup[] = [
  { id: "getting-started", label: "Getting started", items: topic("start") },
  {
    id: "plans-and-pricing",
    label: "Plans and pricing",
    items: topic("plans"),
    link: { label: "See pricing", href: "/pricing" },
  },
  { id: "working-together", label: "Working together", items: topic("working") },
  ...services.map((service) => ({
    id: service.slug,
    label: service.shortLabel,
    items: servicePages[service.slug].faqs,
    link: { label: `More about ${service.shortLabel}`, href: `/services/${service.slug}` },
  })),
];

export const faqHero = {
  headline: "Straight",
  emphasis: "answers.",
  sub: "Everything people ask us before the first call.",
  placeholder: "Search a question",
  empty: "No question matches that yet.",
  emptyCta: { label: "Ask us directly", href: "/contact" },
} as const;
