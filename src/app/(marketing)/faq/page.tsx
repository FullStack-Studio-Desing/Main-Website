import { JsonLd } from "@/components/seo/JsonLd";
import { Closing } from "@/components/sections/Closing";
import { FAQ } from "@/components/sections/FAQ";
import { ServiceFaqs } from "@/components/sections/ServiceFaqs";
import { faqStructuredData, pageMetadata } from "@/lib/seo";

const description =
  "Straight answers about working with FullStack Studio Design: the first 30 days, plans, ad spend, commitment, and what you need to get started.";

export const metadata = pageMetadata({
  title: "FAQ",
  description,
  path: "/faq",
});

export default function FaqPage() {
  return (
    <main>
      <JsonLd data={faqStructuredData(description)} />
      <FAQ page />
      <ServiceFaqs />
      <Closing mascot="owl" />
    </main>
  );
}
