import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt =
  "FullStack Studio Design blog. Straight answers on websites, ads, SEO, and sales growth.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage({
    kicker: "The growth blog",
    title: "Straight answers for US small businesses.",
    subtitle: "Websites, Google and Meta ads, SEO, and sales systems. Real costs, benchmarks, and playbooks.",
    chips: ["Websites", "SEO", "Ads", "Sales growth"],
    mascot: "owl",
    footer: "fullstackstudiodesign.com/blog",
  });
}
