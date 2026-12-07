import { FreeAudit } from "@/components/sections/FreeAudit";
import { ServicesHero } from "@/components/sections/services-index/ServicesHero";
import { CapabilityGrid } from "@/components/sections/services-index/CapabilityGrid";
import { PillarRows } from "@/components/sections/services-index/PillarRows";
import { ServicesClosing } from "@/components/sections/services-index/ServicesClosing";

/**
 * /services: white hero, paper capability grid, white pillar rows, forest
 * free audit, white closing. No forest sits next to forest.
 */
export function ServicesIndex() {
  return (
    <>
      <ServicesHero />
      <CapabilityGrid />
      <PillarRows />
      <FreeAudit />
      <ServicesClosing />
    </>
  );
}
