import { getService } from "@/data/site-copy";
import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const alt = "A service from FullStack Studio Design.";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) return brandOgImage("Services", "Websites, apps, marketing, AI, and CRMs.");
  const subtitle = service.description.length > 110 ? `${service.description.slice(0, 109).trimEnd()}…` : service.description;
  return brandOgImage(service.shortLabel, subtitle);
}
