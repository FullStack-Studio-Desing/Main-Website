import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { PostBody } from "@/components/blog/PostBody";
import {
  faqFromBlocks,
  formatPostDate,
  getAllPosts,
  getPost,
  parseMarkdown,
} from "@/lib/blog";
import { absoluteUrl, pageMetadata, SITE_URL } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return { title: "Page not found", robots: { index: false, follow: false } };
  const base = pageMetadata({
    title: post.title,
    description: post.description,
    path: `/blog/${post.slug}`,
  });
  const image = { url: absoluteUrl(post.image), width: 1600, height: 900, alt: post.imageAlt };
  return {
    ...base,
    keywords: post.keywords,
    authors: [{ name: post.author }],
    openGraph: {
      ...base.openGraph,
      type: "article",
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      images: [image],
    },
    twitter: { ...base.twitter, images: [image.url] },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const blocks = parseMarkdown(post.body);
  const toc = blocks.filter((b) => b.type === "h2") as { text: string; id: string }[];
  const faqs = faqFromBlocks(blocks);
  const url = absoluteUrl(`/blog/${post.slug}`);
  const related = getAllPosts()
    .filter((p) => p.slug !== post.slug)
    .slice(0, 3);

  return (
    <main>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BlogPosting",
              "@id": `${url}#article`,
              mainEntityOfPage: url,
              headline: post.title,
              description: post.description,
              image: [absoluteUrl(post.image)],
              datePublished: post.date,
              dateModified: post.updated ?? post.date,
              articleSection: post.category,
              keywords: post.keywords.join(", "),
              inLanguage: "en-US",
              author: { "@type": "Organization", name: post.author, url: SITE_URL },
              publisher: { "@id": `${SITE_URL}/#organization` },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
                { "@type": "ListItem", position: 2, name: "Blog", item: absoluteUrl("/blog") },
                { "@type": "ListItem", position: 3, name: post.title, item: url },
              ],
            },
            ...(faqs.length
              ? [
                  {
                    "@type": "FAQPage",
                    "@id": `${url}#faq`,
                    mainEntity: faqs.map((f) => ({
                      "@type": "Question",
                      name: f.q,
                      acceptedAnswer: { "@type": "Answer", text: f.a },
                    })),
                  },
                ]
              : []),
          ],
        }}
      />

      <article>
        <header data-hero className="border-b border-rule bg-paper pb-10 pt-32 sm:pb-14 sm:pt-40">
          <div className="mx-auto max-w-[860px] px-6 sm:px-10">
            <nav aria-label="Breadcrumb" className="text-sm font-medium text-soft">
              <Link href="/blog" className="hover:text-leaf">
                Blog
              </Link>{" "}
              / <span className="text-leaf">{post.category}</span>
            </nav>
            <h1 className="mt-4 font-display text-[38px] leading-[1.02] tracking-[-0.025em] text-ink sm:text-[52px] lg:text-[60px]">
              {post.title}
            </h1>
            <p className="mt-5 text-[19px] leading-relaxed text-body">{post.description}</p>
            <p className="mt-6 text-sm font-medium text-soft">
              By {post.author} · <time dateTime={post.date}>{formatPostDate(post.date)}</time> ·{" "}
              {post.readingMinutes} min read
            </p>
          </div>
        </header>

        <div className="bg-white pb-16 pt-10 sm:pb-24 sm:pt-12">
          <div className="mx-auto max-w-[860px] px-6 sm:px-10">
            <Image
              src={post.image}
              alt={post.imageAlt}
              width={1600}
              height={900}
              priority
              sizes="(min-width: 860px) 780px, 100vw"
              className="h-auto w-full rounded-2xl ring-1 ring-rule"
            />

            {toc.length > 2 ? (
              <nav aria-label="In this post" className="mt-10 rounded-2xl bg-paper p-6 ring-1 ring-rule">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-soft">In this post</p>
                <ol className="mt-3 flex list-decimal flex-col gap-1.5 pl-5 text-[16px] marker:text-soft">
                  {toc.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`} className="text-ink hover:text-leaf">
                        {h.text.replace(/\*/g, "")}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            ) : null}

            <div className="mt-10">
              <PostBody blocks={blocks} />
            </div>
          </div>
        </div>
      </article>

      {related.length ? (
        <section aria-labelledby="more-posts" className="border-t border-rule bg-paper py-14 sm:py-20">
          <div className="mx-auto max-w-[1180px] px-6 sm:px-10">
            <h2 id="more-posts" className="text-[28px] font-semibold tracking-[-0.015em] text-ink">
              Keep reading
            </h2>
            <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <li key={p.slug}>
                  <Link href={`/blog/${p.slug}`} className="group block">
                    <Image
                      src={p.image}
                      alt={p.imageAlt}
                      width={1600}
                      height={900}
                      sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                      className="aspect-[16/9] h-auto w-full rounded-2xl object-cover ring-1 ring-rule"
                    />
                    <p className="mt-4 text-[19px] font-semibold leading-snug text-ink group-hover:text-leaf">
                      {p.title}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </main>
  );
}
