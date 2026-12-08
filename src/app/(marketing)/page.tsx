import { Hero } from "@/components/sections/Hero";
import { FreeAudit } from "@/components/sections/FreeAudit";
import { PlatformSpotlight } from "@/components/sections/Platforms";
import { Audience } from "@/components/sections/Audience";
import { Process } from "@/components/sections/Process";
import { WeeklyReport } from "@/components/sections/WeeklyReport";
import { ClientApp } from "@/components/sections/ClientApp";
import { Pricing } from "@/components/sections/Pricing";
import { Proof } from "@/components/sections/Proof";
import { Testimonials } from "@/components/sections/Testimonials";
import { FAQ } from "@/components/sections/FAQ";
import { Closing } from "@/components/sections/Closing";

export default function Home() {
  return (
    <main>
      <Hero />
      <FreeAudit />
      <PlatformSpotlight id="google-ads" />
      <Process />
      <PlatformSpotlight id="meta-ads" />
      <WeeklyReport />
      <PlatformSpotlight id="custom-websites" />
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
