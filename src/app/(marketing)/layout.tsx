import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { AuthLinkCatcher } from "@/components/auth/AuthLinkCatcher";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { GoogleTagManager } from "@/components/analytics/GoogleTagManager";

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <AuthLinkCatcher />
      <GoogleTagManager />
      <GoogleAnalytics />
      <Header />
      {children}
      <Footer />
    </>
  );
}
