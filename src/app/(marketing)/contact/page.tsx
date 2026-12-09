import { contact } from "@/data/site-copy";
import { JsonLd } from "@/components/seo/JsonLd";
import { Contact } from "@/components/sections/Contact";
import { pageMetadata, SITE_NAME, webPageStructuredData } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contact",
  description: contact.body,
  path: "/contact",
});

export default function ContactPage() {
  return (
    <main>
      <JsonLd
        data={webPageStructuredData({
          path: "/contact",
          name: `Contact | ${SITE_NAME}`,
          description: contact.body,
          type: "ContactPage",
        })}
      />
      <Contact />
    </main>
  );
}
