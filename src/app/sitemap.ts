import type { MetadataRoute } from "next";
import { absoluteUrl, indexableRoutes } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return indexableRoutes().map((route) => ({
    url: absoluteUrl(route.path),
    lastModified: route.lastModified ? new Date(`${route.lastModified}T12:00:00Z`) : lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
