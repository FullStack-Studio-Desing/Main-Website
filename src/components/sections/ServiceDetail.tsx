"use client";

import type { Service } from "@/data/site-copy";
import { serviceCrew } from "@/data/service-crew";
import { servicePages } from "@/data/service-pages";
import { FreeAudit } from "@/components/sections/FreeAudit";
import { Closing } from "@/components/sections/Closing";
import { ServiceHero } from "@/components/sections/service-detail/ServiceHero";
import { ServiceProof } from "@/components/sections/service-detail/ServiceProof";
import { ServicePoints } from "@/components/sections/service-detail/ServicePoints";
import { ServiceSteps } from "@/components/sections/service-detail/ServiceSteps";
import { ServiceFaq } from "@/components/sections/service-detail/ServiceFaq";
import { OtherServices } from "@/components/sections/service-detail/OtherServices";

/** Services whose page ends on the free website audit instead of the closing CTA. */
const AUDIT_ENDING = new Set<Service["slug"]>(["websites", "marketing"]);

/**
 * One data-driven template for all seven service pages. Chapters: white hero,
 * forest proof, white points, paper steps, white FAQ, paper other services,
 * then a forest ending (free audit or closing).
 */
export function ServiceDetail({ service }: { service: Service }) {
  const crew = serviceCrew[service.slug];
  const page = servicePages[service.slug];

  return (
    <main>
      <ServiceHero service={service} crew={crew} intro={page.intro} />
      <ServiceProof page={page} />
      <ServicePoints page={page} crew={crew} />
      <ServiceSteps page={page} crew={crew} />
      <ServiceFaq page={page} crew={crew} />
      <OtherServices current={service.slug} />
      {AUDIT_ENDING.has(service.slug) ? <FreeAudit /> : <Closing />}
    </main>
  );
}
