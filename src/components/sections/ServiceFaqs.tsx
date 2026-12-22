import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { servicePages } from "@/data/service-pages";
import { services } from "@/data/site-copy";

/** /faq: the questions from each service page, grouped, with a link to that service. */
export function ServiceFaqs() {
  return (
    <section className="bg-paper py-24 lg:py-32">
      <div className="mx-auto max-w-[1280px] px-6 sm:px-10">
        <DisplayHeading
          emphasis="by service"
          className="text-center text-[36px] sm:text-[48px] lg:text-[56px]"
        >
          Questions
        </DisplayHeading>
        <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-2">
          {services.map((service) => (
            <div key={service.slug} className="flex flex-col rounded-shell bg-white p-8 lg:p-10">
              <h3 className="text-2xl font-medium tracking-[-0.0125em] text-ink">
                {service.shortLabel}
              </h3>
              <dl className="mt-6 flex flex-1 flex-col gap-6">
                {servicePages[service.slug].faqs.map((item) => (
                  <div key={item.q}>
                    <dt className="text-lg font-medium leading-snug text-ink">{item.q}</dt>
                    <dd className="mt-2 text-base leading-relaxed text-body">{item.a}</dd>
                  </div>
                ))}
              </dl>
              <Link
                href={`/services/${service.slug}`}
                className="mt-8 inline-flex items-center gap-2 self-start rounded text-base font-medium text-ink underline-offset-4 outline-none hover:text-leaf hover:underline focus-visible:ring-2 focus-visible:ring-neon"
              >
                More about {service.shortLabel}
                <ArrowRight size={16} weight="bold" aria-hidden />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
