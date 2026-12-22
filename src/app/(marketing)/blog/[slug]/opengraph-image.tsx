import { getPost } from "@/lib/blog";
import { brandOgImage, clipOgText, ogContentType, ogSize, type OgMascot } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "A FullStack Studio Design blog article.";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) {
    return brandOgImage({
      kicker: "The growth blog",
      title: "Straight answers for US small businesses.",
      subtitle: "Websites, ads, SEO, and sales systems.",
      mascot: "owl",
    });
  }

  return brandOgImage({
    kicker: `${post.category} · ${post.readingMinutes} min read`,
    title: post.title,
    subtitle: clipOgText(post.description, 124),
    mascot: mascotForCategory(post.category),
    mascotAlign: "corner",
    footer: "FullStack Studio Design blog",
  });
}

function mascotForCategory(category: string): OgMascot {
  const key = category.toLowerCase();
  if (key.includes("website")) return "otter";
  if (key.includes("sale")) return "panda";
  if (key.includes("seo") || key.includes("ad") || key.includes("market")) return "fox";
  return "owl";
}
