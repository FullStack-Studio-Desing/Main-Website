import { getService } from "@/data/site-copy";
import { brandOgImage, ogContentType, ogSize, visualForService } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "A service from FullStack Studio Design.";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) {
    return brandOgImage({
      title: "One team.",
      mascot: "group",
      graphic: "showcase",
    });
  }

  const visual = visualForService(service.slug);
  return brandOgImage({
    title: visual.title,
    mascot: visual.mascot,
    graphic: visual.graphic,
  });
}
