import type { Metadata } from "next";
import { brand, faq, plans, services, type Service } from "@/data/site-copy";
import { servicePages } from "@/data/service-pages";
import { getAllPosts } from "@/lib/blog";

/**
 * Canonical production origin. Titles, canonicals, the sitemap, and structured
 * data always use this host so preview and local builds cannot create a second
 * copy of the site for Google to index.
 */
export const SITE_URL = "https://fullstackstudiodesign.com";

export const SITE_NAME = brand.name;

export const HOME_TITLE = `${SITE_NAME} | Websites, Ads, and Growth`;

export const HOME_DESCRIPTION =
  "We design, build, and run the websites, ads, and automations that bring you customers. One team, one monthly plan.";

export const TITLE_TEMPLATE = `%s | ${SITE_NAME}`;

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

export function absoluteUrl(path: string): string {
  if (path === "/") return SITE_URL;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export type IndexableRoute = {
  path: string;
  lastModified?: string;
  changeFrequency: "weekly" | "monthly" | "yearly";
  priority: number;
};

/** Public URLs that should be indexed. New services join the sitemap from site copy. */
export function indexableRoutes(): IndexableRoute[] {
  return [
    { path: "/", changeFrequency: "weekly", priority: 1 },
    { path: "/services", changeFrequency: "weekly", priority: 0.9 },
    ...services.map(
      (service): IndexableRoute => ({
        path: `/services/${service.slug}`,
        changeFrequency: "monthly",
        priority: 0.8,
      }),
    ),
    { path: "/pricing", changeFrequency: "monthly", priority: 0.9 },
    { path: "/faq", changeFrequency: "monthly", priority: 0.7 },
    { path: "/blog", changeFrequency: "weekly", priority: 0.8 },
    ...getAllPosts().map(
      (post): IndexableRoute => ({
        path: `/blog/${post.slug}`,
        lastModified: post.updated ?? post.date,
        changeFrequency: "monthly",
        priority: 0.7,
      }),
    ),
    { path: "/contact", changeFrequency: "monthly", priority: 0.7 },
    { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
    { path: "/terms-and-conditions", changeFrequency: "yearly", priority: 0.3 },
  ];
}

/**
 * Not linked from the public site. Disallowed in robots.txt and sent with
 * noindex. /login is intentionally absent: the footer links to it, so Google
 * must be allowed to crawl it and read the noindex tag.
 */
export const PRIVATE_PREFIXES = [
  "/admin",
  "/portal",
  "/api",
  "/auth",
  "/pay",
  "/checkout",
  "/forgot-password",
  "/reset-password",
] as const;

export function pageMetadata(input: {
  title: string;
  description: string;
  path: string;
  /** Use the title as-is, without the site-name template. */
  absoluteTitle?: boolean;
}): Metadata {
  const fullTitle =
    input.absoluteTitle || input.title.includes(SITE_NAME)
      ? input.title
      : `${input.title} | ${SITE_NAME}`;

  return {
    title: input.absoluteTitle ? { absolute: input.title } : input.title,
    description: input.description,
    alternates: { canonical: input.path },
    openGraph: {
      type: "website",
      url: absoluteUrl(input.path),
      title: fullTitle,
      description: input.description,
      siteName: SITE_NAME,
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: input.description,
    },
  };
}

function usdAmount(price: string): string {
  return price.replace(/[^0-9.]/g, "");
}

const areaServed = [
  { "@type": "Country", name: "United States" },
  { "@type": "Country", name: "Canada" },
];

export function organizationGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "ProfessionalService"],
        "@id": ORG_ID,
        name: SITE_NAME,
        alternateName: brand.shortName,
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}/brand/icon.svg`,
        },
        email: brand.email,
        description:
          "FullStack Studio Design designs, builds, and runs websites, native apps, marketing, sales systems, AI automation, and custom CRMs on one monthly plan.",
        areaServed,
        knowsAbout: services.map((service) => service.shortLabel),
        contactPoint: [
          {
            "@type": "ContactPoint",
            contactType: "sales",
            email: brand.email,
            availableLanguage: ["English"],
            hoursAvailable: {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
              opens: "09:00",
              closes: "18:00",
            },
          },
        ],
        makesOffer: plans.map((plan) => ({
          "@type": "Offer",
          name: `${plan.name} plan`,
          description: plan.tagline,
          url: `${SITE_URL}/pricing`,
          price: usdAmount(plan.price),
          priceCurrency: "USD",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: usdAmount(plan.price),
            priceCurrency: "USD",
            unitText: "MONTH",
            referenceQuantity: {
              "@type": "QuantitativeValue",
              value: "1",
              unitCode: "MON",
            },
          },
        })),
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: SITE_URL,
        name: SITE_NAME,
        // Fallbacks, in order, for the site name Google shows above results.
        alternateName: [brand.shortName, new URL(SITE_URL).hostname],
        description: HOME_DESCRIPTION,
        inLanguage: "en-US",
        publisher: { "@id": ORG_ID },
      },
    ],
  };
}

function faqEntities(questions: readonly { q: string; a: string }[]) {
  return questions.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.a,
    },
  }));
}

export function homeStructuredData() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${SITE_URL}/#webpage`,
        url: SITE_URL,
        name: HOME_TITLE,
        description: HOME_DESCRIPTION,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": ORG_ID },
        inLanguage: "en-US",
      },
    ],
  };
}

export function faqStructuredData(description: string) {
  const url = absoluteUrl("/faq");
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${url}#webpage`,
    url,
    name: `FAQ | ${SITE_NAME}`,
    description,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": ORG_ID },
    inLanguage: "en-US",
    mainEntity: faqEntities(faq),
  };
}

export function webPageStructuredData(input: {
  path: string;
  name: string;
  description: string;
  type?: "WebPage" | "ContactPage" | "CollectionPage";
}) {
  return {
    "@context": "https://schema.org",
    "@type": input.type ?? "WebPage",
    "@id": `${absoluteUrl(input.path)}#webpage`,
    url: absoluteUrl(input.path),
    name: input.name,
    description: input.description,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": ORG_ID },
    inLanguage: "en-US",
  };
}

export function servicesIndexStructuredData(description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${absoluteUrl("/services")}#webpage`,
    url: absoluteUrl("/services"),
    name: `Services | ${SITE_NAME}`,
    description,
    isPartOf: { "@id": WEBSITE_ID },
    inLanguage: "en-US",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: services.map((service, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: service.shortLabel,
        url: absoluteUrl(`/services/${service.slug}`),
      })),
    },
  };
}

export function serviceStructuredData(service: Service) {
  const path = `/services/${service.slug}`;
  const url = absoluteUrl(path);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: `${service.shortLabel} | ${SITE_NAME}`,
        description: service.description,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": `${url}#service` },
        inLanguage: "en-US",
      },
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: service.title,
        serviceType: service.shortLabel,
        description: service.description,
        url,
        provider: { "@id": ORG_ID },
        areaServed,
        category: service.category,
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        url,
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: faqEntities(servicePages[service.slug].faqs),
      },
    ],
  };
}
