import { JsonLd } from "@/components/seo/JsonLd";
import { Closing } from "@/components/sections/Closing";
import { PlanCompare } from "@/components/sections/pricing-page/PlanCompare";
import { PricingFit } from "@/components/sections/pricing-page/PricingFit";
import { PricingHero } from "@/components/sections/pricing-page/PricingHero";
import { ProjectPackages } from "@/components/sections/pricing-page/ProjectPackages";
import { plans } from "@/data/site-copy";
import { pageMetadata, SITE_NAME, webPageStructuredData } from "@/lib/seo";

const description = `Flat monthly plans: ${plans
  .map((plan) => `${plan.name} ${plan.price}`)
  .join(", ")} a month. Or pay once for a landing page, website, online store, or mobile app.`;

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
      <PricingHero />
      <PlanCompare />
      <ProjectPackages />
      <PricingFit />
      <Closing secondary={{ label: "Read the FAQ", href: "/faq" }} />
    </main>
  );
}
