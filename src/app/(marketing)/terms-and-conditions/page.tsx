import Link from "next/link";
import type { ReactNode } from "react";
import { LegalPage } from "@/components/legal/LegalPage";
import { JsonLd } from "@/components/seo/JsonLd";
import { brand } from "@/data/site-copy";
import { pageMetadata, SITE_NAME, webPageStructuredData } from "@/lib/seo";

const description = `The terms that apply to ${brand.name}'s services, website, client portal, and iPhone app.`;

export const metadata = pageMetadata({
  title: "Terms and Conditions",
  description,
  path: "/terms-and-conditions",
});

const LAST_UPDATED = "December 3, 2026";

function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-sage">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

function Mail() {
  return (
    <a
      href={`mailto:${brand.email}`}
      className="text-leaf underline-offset-2 hover:underline"
    >
      {brand.email}
    </a>
  );
}

export default function TermsAndConditionsPage() {
  return (
    <>
    <JsonLd
      data={webPageStructuredData({
        path: "/terms-and-conditions",
        name: `Terms and Conditions | ${SITE_NAME}`,
        description,
      })}
    />
    <LegalPage
      title="Terms and"
      emphasis="Conditions"
      updated={LAST_UPDATED}
      sections={[
        {
          title: "About these terms",
          content: (
            <>
              <p>
                These terms apply when you use fullstackstudiodesign.com, our
                client portal, or the FullStack Studio iPhone app, and when you
                buy services from {brand.name} (&ldquo;we&rdquo;,
                &ldquo;us&rdquo;). By using them, you agree to these terms. If
                you have a signed service agreement with us, that agreement
                controls wherever it differs from these terms.
              </p>
            </>
          ),
        },

        {
          title: "Our services",
          content: (
            <>
              <p>
                We provide web design and development, app development, digital
                marketing, AI automation, CRM, and related services, usually
                under a monthly plan. Each engagement&rsquo;s scope,
                deliverables, and timeline are set out in your plan, proposal,
                or service agreement. Work outside that scope is quoted
                separately before we start it.
              </p>
            </>
          ),
        },

        {
          title: "Pricing and billing",
          content: (
            <>
              <List
                items={[
                  "Prices are in US dollars. Monthly plans are billed in advance at the start of each billing period. One-time projects are billed as described in your proposal.",
                  "Invoices are due by the date shown on them. You can pay by card from the invoice link or your client portal.",
                  "Card payments are processed by Mercado Pago in Mexican pesos, converted from the US dollar amount at the exchange rate on the day of the charge. Your bank may add its own foreign-transaction fees.",
                  "If you save a card on file, you authorize us to charge it for invoices you approve and for recurring plan charges, until you remove it or end your plan.",
                  "Advertising spend is not included in plan fees. Ad platforms such as Google and Meta bill it to you directly.",
                  "We may pause work on accounts with past-due invoices after letting you know.",
                ]}
              />
            </>
          ),
        },

        {
          title: "Refunds",
          content: (
            <>
              <p>
                Because our fees pay for time and work already delivered,
                payments are generally non-refundable. If you were charged in
                error or believe a charge is wrong, email <Mail /> within 30
                days and we&rsquo;ll review it. Approved refunds go back to the
                original card in the same currency it was charged in.
              </p>
            </>
          ),
        },

        {
          title: "Plan changes and cancellation",
          content: (
            <>
              <p>
                You can upgrade your plan at any time. Minimum terms, notice
                periods, and cancellation details are agreed in your service
                agreement or discussed on your first call. When a plan ends,
                we&rsquo;ll stop recurring charges and help hand over your
                accounts and files.
              </p>
            </>
          ),
        },

        {
          title: "What we need from you",
          content: (
            <>
              <List
                items={[
                  "Timely access to your website, hosting, analytics, ad, and other accounts we need for the work.",
                  "Content, feedback, and approvals when we ask for them. Delays on your side can move timelines.",
                  "Confirmation that you have the rights to any content, logos, images, and data you give us.",
                  "Accurate company and billing details.",
                ]}
              />
            </>
          ),
        },

        {
          title: "Client portal and app accounts",
          content: (
            <>
              <p>
                Keep your sign-in details private and let us know right away if
                you think someone else has accessed your account. You&rsquo;re
                responsible for activity under your account, including team
                members you add. Use the portal and app only for working with
                us: don&rsquo;t upload unlawful or harmful files, try to access
                other clients&rsquo; information, or interfere with the service.
              </p>
              <p>
                Support tickets are answered within one business day. Contracts
                you accept in the portal by typing your name are binding, just
                like a signature.
              </p>
            </>
          ),
        },

        {
          title: "Ownership",
          content: (
            <>
              <List
                items={[
                  "Once paid in full, you own the final deliverables we create specifically for you, such as your website design, content, and custom code.",
                  "We keep ownership of our own tools, templates, frameworks, and know-how, and grant you a license to use them as part of your deliverables.",
                  "Third-party software, plugins, fonts, and stock media remain under their own licenses.",
                  "Unless you ask us not to, we may show non-confidential work we did for you in our portfolio.",
                ]}
              />
            </>
          ),
        },

        {
          title: "Third-party services",
          content: (
            <>
              <p>
                Our work relies on platforms we don&rsquo;t control, such as
                hosting providers, Google, Meta, app stores, and payment
                processors. Their terms apply to your use of them, and
                we&rsquo;re not responsible for their outages, policy changes,
                or decisions, such as ad approvals or search rankings.
              </p>
            </>
          ),
        },

        {
          title: "Results",
          content: (
            <>
              <p>
                We work hard to grow your business, but marketing, search, and
                sales results depend on many factors outside our control. We
                don&rsquo;t guarantee specific rankings, traffic, leads, or
                revenue.
              </p>
            </>
          ),
        },

        {
          title: "Confidentiality",
          content: (
            <>
              <p>
                We keep your non-public business information confidential and
                use it only to provide our services. How we handle personal
                information is described in our{" "}
                <Link
                  href="/privacy-policy"
                  className="text-leaf underline-offset-2 hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </>
          ),
        },

        {
          title: "Limitation of liability",
          content: (
            <>
              <p>
                Our services are provided &ldquo;as is&rdquo; to the extent the
                law allows. We&rsquo;re not liable for indirect or consequential
                losses, such as lost profits, lost data, or business
                interruption. Our total liability for any claim is limited to
                the fees you paid us in the three months before the claim arose.
                Nothing in these terms limits liability that can&rsquo;t be
                limited by law.
              </p>
            </>
          ),
        },

        {
          title: "Ending access",
          content: (
            <>
              <p>
                We may suspend or close portal and app access if these terms are
                seriously or repeatedly broken, if invoices remain unpaid, or if
                required by law. Sections that by their nature should continue,
                such as payment obligations, ownership, and liability limits,
                survive after our work together ends.
              </p>
            </>
          ),
        },

        {
          title: "Changes to these terms",
          content: (
            <>
              <p>
                We may update these terms from time to time and will change the
                date above when we do. For significant changes, we&rsquo;ll let
                active clients know by email or in the portal. Continuing to use
                our services after an update means you accept the new terms.
              </p>
            </>
          ),
        },

        {
          title: "Contact",
          content: (
            <>
              <p>
                Questions about these terms? Email us at <Mail />.
              </p>
            </>
          ),
        },
      ]}
    />
    </>
  );
}
