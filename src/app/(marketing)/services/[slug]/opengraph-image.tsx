import { getService } from "@/data/site-copy";
import { brandOgImage, clipOgText, mascotForService, ogContentType, ogSize } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "A service from FullStack Studio Design.";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) {
    return brandOgImage({
      kicker: "Services",
      title: "Seven capabilities. One team.",
      subtitle: "Websites, apps, marketing, AI, and CRMs.",
      mascot: "group",
    });
  }

  return brandOgImage({
    kicker: `${service.category} · ${service.shortLabel}`,
    title: service.title,
    subtitle: clipOgText(service.description, 150),
    mascot: mascotForService(service.slug),
    footer: "One Team · Flat Monthly Plan",
  });
}
