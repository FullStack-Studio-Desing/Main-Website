"use client";

import type { Service } from "@/data/site-copy";
import { serviceCrew } from "@/data/service-crew";
import { servicePages } from "@/data/service-pages";
import { Closing } from "@/components/sections/Closing";
import { ServiceHero } from "@/components/sections/service-detail/ServiceHero";
import { ServiceProof } from "@/components/sections/service-detail/ServiceProof";
import { ServicePoints } from "@/components/sections/service-detail/ServicePoints";
import { ServiceSteps } from "@/components/sections/service-detail/ServiceSteps";
import { ServiceFaq } from "@/components/sections/service-detail/ServiceFaq";
import { OtherServices } from "@/components/sections/service-detail/OtherServices";
import { InteractiveShowcase } from "@/components/sections/InteractiveShowcase";

/**
 * One data-driven template for all seven service pages. Chapters: white hero,
 * forest proof, white points, paper steps, white FAQ, paper other services,
 * then the forest closing. Websites inserts the interactive concept gallery
 * after the points chapter. (Websites and marketing carry their free-audit
 * offer in the proof chapter, so the page never shows two before/after cards.)
 */
export function ServiceDetail({ service }: { service: Service }) {
  const crew = serviceCrew[service.slug];
  const page = servicePages[service.slug];

  return (
    <main>
      <ServiceHero service={service} crew={crew} intro={page.intro} />
      <ServiceProof page={page} />
      <ServicePoints page={page} crew={crew} />
      {service.slug === "websites" && <InteractiveShowcase />}
      <ServiceSteps page={page} crew={crew} />
      <ServiceFaq page={page} crew={crew} />
      <OtherServices current={service.slug} />
      {/* Never end on the same character the hero opened with. */}
      <Closing mascot={crew.mascot === "panda" ? "owl" : "panda"} />
    </main>
  );
}
