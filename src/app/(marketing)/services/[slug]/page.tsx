import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getService, services } from "@/data/site-copy";
import { JsonLd } from "@/components/seo/JsonLd";
import { ServiceDetail } from "@/components/sections/ServiceDetail";
import { pageMetadata, serviceStructuredData } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) return { title: "Page not found", robots: { index: false, follow: false } };

  return pageMetadata({
    title: service.shortLabel,
    description: service.description,
    path: `/services/${service.slug}`,
  });
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound();

  return (
    <>
      <JsonLd data={serviceStructuredData(service)} />
      <ServiceDetail service={service} />
    </>
  );
}
