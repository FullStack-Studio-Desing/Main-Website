import type { NextConfig } from "next";

const mediaHost = (() => {
  const raw =
    process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.trim() ||
    "https://pub-95a4793aaea94b2b99d642e24003ffe5.r2.dev";
  try {
    return new URL(raw).hostname;
  } catch {
    return "pub-95a4793aaea94b2b99d642e24003ffe5.r2.dev";
  }
})();

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: mediaHost,
        pathname: "/**",
      },
    ],
  },
  async redirects() {
    const www = { type: "host" as const, value: "www.fullstackstudiodesign.com" };
    // Routes removed in the 2026 redesign; keep old indexed URLs alive.
    return [
      { source: "/packages", destination: "/#pricing", permanent: true },
      { source: "/faq", destination: "/", permanent: true },
      { source: "/blog", destination: "/", permanent: true },
      { source: "/service", destination: "/services", permanent: true },
      { source: "/privacy", destination: "/privacy-policy", permanent: true },
      { source: "/terms", destination: "/terms-and-conditions", permanent: true },
      {
        source: "/:path*",
        has: [www],
        destination: "https://fullstackstudiodesign.com/:path*",
        permanent: true,
      },
      {
        source: "/",
        has: [www],
        destination: "https://fullstackstudiodesign.com",
        permanent: true,
      },
    ];
  },
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    const privateSources = [
      "/admin",
      "/admin/:path*",
      "/portal",
      "/portal/:path*",
      "/api/:path*",
      "/auth/:path*",
      "/pay/:path*",
      "/checkout",
      "/login",
      "/forgot-password",
      "/reset-password",
    ];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Language", value: "en" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      ...privateSources.map((source) => ({ source, headers: noindex })),
    ];
  },
};

export default nextConfig;
