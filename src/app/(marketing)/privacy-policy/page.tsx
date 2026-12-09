import type { ReactNode } from "react";
import { LegalPage } from "@/components/legal/LegalPage";
import { JsonLd } from "@/components/seo/JsonLd";
import { brand } from "@/data/site-copy";
import { pageMetadata, SITE_NAME, webPageStructuredData } from "@/lib/seo";

const description = `How ${brand.name} collects, uses, and protects your information on our website, client portal, and iPhone app.`;

export const metadata = pageMetadata({
  title: "Privacy Policy",
  description,
  path: "/privacy-policy",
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

export default function PrivacyPolicyPage() {
  return (
    <>
    <JsonLd
      data={webPageStructuredData({
        path: "/privacy-policy",
        name: `Privacy Policy | ${SITE_NAME}`,
        description,
      })}
    />
    <LegalPage
      title="Privacy"
      emphasis="Policy"
      updated={LAST_UPDATED}
      sections={[
        {
          title: "Who we are",
          content: (
            <>
              <p>
                {brand.name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) designs,
                builds, and runs websites, apps, marketing, and automations for
                businesses. This policy explains what information we collect
                through fullstackstudiodesign.com, our client portal, and the
                FullStack Studio iPhone app, how we use it, and the choices you
                have.
              </p>
            </>
          ),
        },

        {
          title: "Information you give us",
          content: (
            <>
              <List
                items={[
                  <>
                    <strong className="text-ink">
                      Contact and chat forms.
                    </strong>{" "}
                    Your name, email, phone number, company, budget, the service
                    you&rsquo;re interested in, and your message.
                  </>,
                  <>
                    <strong className="text-ink">
                      Client portal and app accounts.
                    </strong>{" "}
                    Your name, email, and password (stored only as a secure hash
                    by our authentication provider), your company details, team
                    contacts, and, if you provide it for invoicing, your tax ID.
                  </>,
                  <>
                    <strong className="text-ink">Work with us.</strong> Support
                    tickets and replies, files you upload, feedback on project
                    updates, meeting requests and proposed times, and contract
                    acceptances (the name you type and when you accepted).
                  </>,
                  <>
                    <strong className="text-ink">Payments.</strong> Card numbers
                    and security codes go directly to Mercado Pago and never
                    reach our servers. We keep only the card brand, last four
                    digits, expiry, cardholder name, and your payment history.
                  </>,
                ]}
              />
            </>
          ),
        },

        {
          title: "Information collected automatically",
          content: (
            <>
              <List
                items={[
                  <>
                    <strong className="text-ink">Analytics.</strong> On our
                    public pages we use Google Analytics and Google Tag Manager
                    to understand which pages are visited, how people find us,
                    and what devices they use. These tools set cookies and
                    receive your IP address.
                  </>,
                  <>
                    <strong className="text-ink">Approximate location.</strong>{" "}
                    To greet visitors by city, our site looks up an approximate
                    location from your IP address using GeoJS. We don&rsquo;t
                    store that result.
                  </>,
                  <>
                    <strong className="text-ink">Sign-in cookies.</strong> The
                    client portal uses cookies to keep you signed in.
                    They&rsquo;re required for the portal to work.
                  </>,
                  <>
                    <strong className="text-ink">The iPhone app.</strong> If you
                    allow notifications, we store your device&rsquo;s push token
                    to send you alerts about tickets, invoices, and projects.
                    Your sign-in session is kept in the iOS Keychain, and
                    display choices like your card color stay on your device.
                  </>,
                  <>
                    <strong className="text-ink">Technical logs.</strong> Our
                    hosting providers record standard request data such as IP
                    address, browser, and time, for security and
                    troubleshooting.
                  </>,
                ]}
              />
            </>
          ),
        },

        {
          title: "Your business's marketing data",
          content: (
            <>
              <p>
                When you ask us to manage or report on your marketing, and you
                give us access, we connect to accounts such as Google Analytics,
                Google Search Console, Google Ads, and Meta to show results in
                your portal. We use this data only to deliver and report on our
                services to you.
              </p>
            </>
          ),
        },

        {
          title: "How we use your information",
          content: (
            <>
              <List
                items={[
                  "Answer your questions and send proposals.",
                  "Provide our services: run your portal account, deliver projects, and handle support.",
                  "Send invoices, take payments you authorize, and keep billing records.",
                  "Send service emails and notifications, such as ticket replies, meeting confirmations, invoices, and security alerts.",
                  "Keep our services secure and prevent fraud.",
                  "Understand and improve our website.",
                  "Meet legal, tax, and accounting obligations.",
                ]}
              />
              <p>
                We don&rsquo;t sell your personal information, and we
                don&rsquo;t share it for others&rsquo; advertising.
              </p>
            </>
          ),
        },

        {
          title: "Service providers we use",
          content: (
            <>
              <p>
                We share information only with companies that help us run our
                services, and only what they need:
              </p>
              <List
                items={[
                  "Supabase: database and account sign-in.",
                  "Vercel: website hosting.",
                  "Cloudflare: file storage for uploads and email images.",
                  "Mercado Pago: card payments and saved cards.",
                  "Resend and Google Workspace: sending email.",
                  "Google: Analytics, Tag Manager, Calendar, and Meet for scheduled meetings.",
                  "Apple: delivering push notifications to the iPhone app.",
                  "GeoJS: approximate location lookup.",
                ]}
              />
              <p>
                We may also disclose information when the law requires it, to
                protect our rights or the safety of others, or as part of a
                business sale or merger.
              </p>
            </>
          ),
        },

        {
          title: "How long we keep it",
          content: (
            <>
              <p>
                We keep account and project information while you&rsquo;re a
                client and for a reasonable period afterward. Invoices and
                payment records are kept as long as tax and accounting rules
                require. Inquiries from people who don&rsquo;t become clients
                are deleted when they&rsquo;re no longer needed. You can ask us
                to delete your information at any time (see below).
              </p>
            </>
          ),
        },

        {
          title: "Security",
          content: (
            <>
              <p>
                We use encrypted connections, access controls, and providers
                with strong security practices. Portal files are private and
                shared through short-lived links. No system is perfectly secure,
                so please use a strong, unique password and tell us right away
                if you suspect a problem.
              </p>
            </>
          ),
        },

        {
          title: "Your choices and rights",
          content: (
            <>
              <List
                items={[
                  <>
                    Ask for a copy of your information, or ask us to correct or
                    delete it. Email <Mail /> and we&rsquo;ll respond within 30
                    days.
                  </>,
                  "Turn off notifications in the iPhone app or iOS Settings at any time.",
                  <>
                    Block or delete cookies in your browser, or opt out of
                    Google Analytics with Google&rsquo;s{" "}
                    <a
                      href="https://tools.google.com/dlpage/gaoptout"
                      className="text-leaf underline-offset-2 hover:underline"
                      target="_blank"
                      rel="noreferrer"
                    >
                      opt-out add-on
                    </a>
                    .
                  </>,
                  "Depending on where you live (for example California, Canada, Mexico, or the EU), you may have additional rights. We honor them on request.",
                ]}
              />
            </>
          ),
        },

        {
          title: "Children",
          content: (
            <>
              <p>
                Our services are for businesses and aren&rsquo;t directed to
                children under 16. We don&rsquo;t knowingly collect their
                information.
              </p>
            </>
          ),
        },

        {
          title: "International transfers",
          content: (
            <>
              <p>
                We serve clients in the United States, Canada, and beyond, and
                our providers may process information in other countries. When
                they do, we rely on their contractual and security safeguards.
              </p>
            </>
          ),
        },

        {
          title: "Changes to this policy",
          content: (
            <>
              <p>
                We&rsquo;ll update this page when our practices change and
                revise the date above. For significant changes, we&rsquo;ll let
                clients know by email or in the portal.
              </p>
            </>
          ),
        },

        {
          title: "Contact",
          content: (
            <>
              <p>
                Questions or requests about your privacy? Email us at <Mail />.
              </p>
            </>
          ),
        },
      ]}
    />
    </>
  );
}
