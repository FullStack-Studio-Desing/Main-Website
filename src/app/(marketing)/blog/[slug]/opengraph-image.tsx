import { getPost } from "@/lib/blog";
import { brandOgImage, ogContentType, ogSize, type OgGraphic, type OgMascot } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "A FullStack Studio Design blog article.";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) {
    return brandOgImage({
      title: "Growth blog.",
      mascot: "owl",
      graphic: "performance",
    });
  }

  const visual = visualForCategory(post.category);
  return brandOgImage({
    title: post.title,
    mascot: visual.mascot,
    graphic: visual.graphic,
  });
}

function visualForCategory(category: string): { mascot: OgMascot; graphic: OgGraphic } {
  const key = category.toLowerCase();
  if (key.includes("website")) return { mascot: "otter", graphic: "browser" };
  if (key.includes("sale")) return { mascot: "panda", graphic: "funnel" };
  if (key.includes("ad") || key.includes("market") || key.includes("seo")) return { mascot: "fox", graphic: "ads" };
  return { mascot: "owl", graphic: "performance" };
}
