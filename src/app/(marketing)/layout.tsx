import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { AuthLinkCatcher } from "@/components/auth/AuthLinkCatcher";
import { GoogleTagManager } from "@/components/analytics/GoogleTagManager";

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // `contents`: a hook for the marketing type rules in globals.css, no box.
    <div className="mkt-type contents">
      <AuthLinkCatcher />
      <GoogleTagManager />
      <Header />
      {children}
      <Footer />
    </div>
  );
}
