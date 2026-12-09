import type { MetadataRoute } from "next";
import { HOME_DESCRIPTION, SITE_NAME } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "FullStack Studio",
    description: HOME_DESCRIPTION,
    start_url: "/",
    scope: "/",
    display: "browser",
    background_color: "#122314",
    theme_color: "#122314",
    lang: "en",
    icons: [
      {
        src: "/brand/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
