import type { CrewId, CrewPoseId } from "@/data/crew";
import type { ServiceSlug } from "@/data/site-copy";
import { brandLogos, type BrandLogo } from "@/components/graphics/BrandLogoRow";

/**
 * Which crew member fronts each service, its accent color, and the platforms
 * shown in its "Works with" row. Services without their own character yet use
 * the whole crew (`"group"`); swap in a CrewId when a new mascot exists.
 * Only list platforms the studio actually works with.
 */
export type ServiceCrew = {
  mascot: CrewId | "group";
  /** Optional alternate pose for the hero (see `crewPoses`). */
  pose?: CrewPoseId;
  accent: string;
  logos: readonly BrandLogo[];
};

export const serviceCrew: Record<ServiceSlug, ServiceCrew> = {
  websites: {
    mascot: "otter",
    accent: "#2E7D32",
    logos: [brandLogos.wordpress, brandLogos.shopify, brandLogos.stripe, brandLogos.google],
  },
  "app-development": {
    mascot: "group",
    accent: "#26A200",
    logos: [],
  },
  marketing: {
    mascot: "fox",
    pose: "fox-laptop",
    accent: "#4285F4",
    logos: [brandLogos.googleAds, brandLogos.meta, brandLogos.google, brandLogos.klaviyo],
  },
  "sales-growth": {
    mascot: "panda",
    accent: "#FF7A59",
    logos: [brandLogos.hubspot, brandLogos.gohighlevel, brandLogos.klaviyo, brandLogos.stripe],
  },
  "ai-automation": {
    mascot: "group",
    accent: "#26A200",
    logos: [brandLogos.hubspot, brandLogos.gohighlevel],
  },
  "ai-employees": {
    mascot: "group",
    accent: "#26A200",
    logos: [],
  },
  "custom-crm": {
    mascot: "panda",
    pose: "panda-phone",
    accent: "#FF7A59",
    logos: [brandLogos.hubspot, brandLogos.gohighlevel, brandLogos.stripe],
  },
};
