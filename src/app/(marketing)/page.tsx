import { JsonLd } from "@/components/seo/JsonLd";
import { HOME_DESCRIPTION, HOME_TITLE, homeStructuredData, pageMetadata } from "@/lib/seo";
import { Hero } from "@/components/sections/Hero";
import { FreeAudit } from "@/components/sections/FreeAudit";
import { PlatformSpotlight } from "@/components/sections/Platforms";
import { Audience } from "@/components/sections/Audience";
import { Process } from "@/components/sections/Process";
import { WeeklyReport } from "@/components/sections/WeeklyReport";
import { ClientApp } from "@/components/sections/ClientApp";
import { Pricing } from "@/components/sections/Pricing";
import { Proof } from "@/components/sections/Proof";
import { InteractiveShowcase } from "@/components/sections/InteractiveShowcase";
import { Testimonials } from "@/components/sections/Testimonials";
import { FAQ } from "@/components/sections/FAQ";
import { Closing } from "@/components/sections/Closing";

export const metadata = pageMetadata({
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  path: "/",
  absoluteTitle: true,
});

export default function Home() {
  return (
    <main>
      <JsonLd data={homeStructuredData()} />
      <Hero />
      <FreeAudit />
      <PlatformSpotlight id="google-ads" />
      <Process />
      <PlatformSpotlight id="meta-ads" />
      <WeeklyReport />
      <PlatformSpotlight id="custom-websites" />
      <InteractiveShowcase />
      <Testimonials />
      <PlatformSpotlight id="hubspot" />
      <Audience />
      <ClientApp />
      <Pricing />
      <Proof />
      <FAQ />
      <Closing />
    </main>
  );
}
