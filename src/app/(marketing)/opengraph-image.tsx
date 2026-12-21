import { brandOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt =
  "FullStack Studio Design. Grow your business. We'll handle the tech. Websites, apps, SEO, ads, and AI automations.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return brandOgImage({
    flagship: true,
    title: "Grow your business. We'll handle the tech.",
    subtitle:
      "Websites, mobile apps, SEO, ads and AI automations for US small businesses. One team, one monthly plan.",
    chips: ["Websites", "Mobile Apps", "SEO & Ads", "Automations"],
    footer: "One Team · Flat Monthly Plan",
  });
}
