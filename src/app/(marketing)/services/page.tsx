import { JsonLd } from "@/components/seo/JsonLd";
import { ServicesIndex } from "@/components/sections/ServicesIndex";
import { pageMetadata, servicesIndexStructuredData } from "@/lib/seo";

const description =
  "Websites, native apps, marketing, sales growth, AI automation, AI employees, and custom CRMs. Seven capabilities, one team.";

export const metadata = pageMetadata({
  title: "Services",
  description,
  path: "/services",
});

export default function ServicesIndexPage() {
  return (
    <main>
      <JsonLd data={servicesIndexStructuredData(description)} />
      <ServicesIndex />
    </main>
  );
}
