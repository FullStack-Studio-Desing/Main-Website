import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { JsonLd } from "@/components/seo/JsonLd";
import { formatPostDate, getAllPosts } from "@/lib/blog";
import { absoluteUrl, pageMetadata, SITE_NAME, SITE_URL } from "@/lib/seo";

const title = "Blog: Websites, Ads, and Sales Growth for US Businesses";
const description =
  "Straight answers on websites, Google and Meta ads, SEO, and sales systems for US small businesses. Real costs, benchmarks, and playbooks from our studio.";

export const metadata = pageMetadata({ title, description, path: "/blog" });

export default function BlogIndexPage() {
  const posts = getAllPosts();

  return (
    <main>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          "@id": `${absoluteUrl("/blog")}#blog`,
          url: absoluteUrl("/blog"),
          name: `${SITE_NAME} Blog`,
          description,
          inLanguage: "en-US",
          publisher: { "@id": `${SITE_URL}/#organization` },
          blogPost: posts.map((p) => ({
            "@type": "BlogPosting",
            headline: p.title,
            url: absoluteUrl(`/blog/${p.slug}`),
            datePublished: p.date,
            image: absoluteUrl(p.image),
          })),
        }}
      />
      <section data-hero className="border-b border-rule bg-paper pb-12 pt-32 sm:pb-16 sm:pt-40">
        <div className="mx-auto max-w-[1180px] px-6 sm:px-10">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-leaf">The growth blog</p>
          <h1 className="mt-4 max-w-4xl font-display text-[44px] leading-[0.95] tracking-[-0.03em] text-ink sm:text-[64px] lg:text-[80px]">
            More customers, explained plainly
          </h1>
          <p className="mt-6 max-w-2xl text-[19px] leading-relaxed text-body">
            Websites, ads, SEO, and sales systems for US businesses that want growth they can measure.
            New posts every week.
          </p>
        </div>
      </section>

      <section className="bg-white py-12 sm:py-16 lg:py-20">
        <div className="mx-auto grid max-w-[1180px] gap-x-8 gap-y-12 px-6 sm:grid-cols-2 sm:px-10 lg:grid-cols-3">
          {posts.map((post, i) => (
            <article key={post.slug} className="group flex flex-col">
              <Link href={`/blog/${post.slug}`} className="block overflow-hidden rounded-2xl ring-1 ring-rule">
                <Image
                  src={post.image}
                  alt={post.imageAlt}
                  width={1600}
                  height={900}
                  priority={i < 3}
                  sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                  className="aspect-[16/9] h-auto w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </Link>
              <p className="mt-5 text-sm font-medium text-soft">
                <span className="text-leaf">{post.category}</span> · {formatPostDate(post.date)} ·{" "}
                {post.readingMinutes} min read
              </p>
              <h2 className="mt-2 text-[22px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                <Link href={`/blog/${post.slug}`} className="hover:text-leaf">
                  {post.title}
                </Link>
              </h2>
              <p className="mt-3 text-[16px] leading-relaxed text-body">{post.description}</p>
              <Link
                href={`/blog/${post.slug}`}
                className="mt-4 inline-flex items-center gap-1.5 self-start text-[15px] font-semibold text-ink hover:text-leaf"
                aria-label={`Read: ${post.title}`}
              >
                Read the post <ArrowRight size={15} weight="bold" aria-hidden />
              </Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
