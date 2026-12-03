import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { GoogleTagManager } from "@/components/analytics/GoogleTagManager";

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <GoogleTagManager />
      <Header />
      {children}
      <Footer />
    </>
  );
}
