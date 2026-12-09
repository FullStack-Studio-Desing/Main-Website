import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { AuthLinkCatcher } from "@/components/auth/AuthLinkCatcher";
import { GoogleTagManager } from "@/components/analytics/GoogleTagManager";
import { JsonLd } from "@/components/seo/JsonLd";
import { organizationGraph, TITLE_TEMPLATE } from "@/lib/seo";

export const metadata: Metadata = {
  title: {
    default: "Page not found",
    template: TITLE_TEMPLATE,
  },
};

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // `contents`: a hook for the marketing type rules in globals.css, no box.
    <div className="mkt-type contents">
      <JsonLd data={organizationGraph()} />
      <AuthLinkCatcher />
      <GoogleTagManager />
      <Header />
      {children}
      <Footer />
    </div>
  );
}
