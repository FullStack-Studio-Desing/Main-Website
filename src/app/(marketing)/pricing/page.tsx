import { JsonLd } from "@/components/seo/JsonLd";
import { ClientApp } from "@/components/sections/ClientApp";
import { Closing } from "@/components/sections/Closing";
import { Pricing } from "@/components/sections/Pricing";
import { Proof } from "@/components/sections/Proof";
import { plans } from "@/data/site-copy";
import { pageMetadata, SITE_NAME, webPageStructuredData } from "@/lib/seo";

const description = `Flat monthly plans for websites, SEO, ads, and automation: ${plans
  .map((plan) => `${plan.name} ${plan.price}`)
  .join(", ")} a month. No hourly billing, no surprise invoices.`;

export const metadata = pageMetadata({
  title: "Pricing",
  description,
  path: "/pricing",
});

export default function PricingPage() {
  return (
    <main>
      <JsonLd
        data={webPageStructuredData({
          path: "/pricing",
          name: `Pricing | ${SITE_NAME}`,
          description,
        })}
      />
      <Pricing page />
      <ClientApp />
      <Proof />
      <Closing secondary={{ label: "Read the FAQ", href: "/faq" }} />
    </main>
  );
}
