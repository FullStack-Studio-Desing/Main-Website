import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import type { Block } from "@/lib/blog";

/** Inline Markdown: **bold**, *italic*, [text](href). Internal links use next/link. */
function inline(text: string, keyBase = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyBase}-${n++}`;
    if (m[1]) out.push(<strong key={key} className="font-semibold text-ink">{inline(m[1], key)}</strong>);
    else if (m[2]) out.push(<em key={key}>{inline(m[2], key)}</em>);
    else {
      const href = m[4];
      const cls = "font-medium text-leaf underline decoration-leaf/40 underline-offset-[3px] hover:decoration-leaf";
      out.push(
        href.startsWith("/") ? (
          <Link key={key} href={href} className={cls}>
            {m[3]}
          </Link>
        ) : (
          <a key={key} href={href} className={cls} target="_blank" rel="noopener">
            {m[3]}
          </a>
        ),
      );
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function PostBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="flex flex-col gap-5 text-[18px] leading-[1.75] text-body">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "h2":
            return (
              <h2
                key={i}
                id={b.id}
                className="mt-8 scroll-mt-28 text-[28px] font-semibold leading-tight tracking-[-0.015em] text-ink sm:text-[32px]"
              >
                {inline(b.text, `h${i}`)}
              </h2>
            );
          case "h3":
            return (
              <h3
                key={i}
                id={b.id}
                className="mt-4 scroll-mt-28 text-[21px] font-semibold leading-snug text-ink"
              >
                {inline(b.text, `h${i}`)}
              </h3>
            );
          case "p":
            return <p key={i}>{inline(b.text, `p${i}`)}</p>;
          case "ul":
            return (
              <ul key={i} className="flex list-disc flex-col gap-2 pl-6 marker:text-leaf">
                {b.items.map((item, j) => (
                  <li key={j}>{inline(item, `u${i}-${j}`)}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i} className="flex list-decimal flex-col gap-2 pl-6 marker:font-semibold marker:text-leaf">
                {b.items.map((item, j) => (
                  <li key={j}>{inline(item, `o${i}-${j}`)}</li>
                ))}
              </ol>
            );
          case "quote":
            return (
              <blockquote
                key={i}
                className="my-2 border-l-4 border-neon bg-mint/50 py-4 pl-5 pr-4 text-[19px] font-medium leading-relaxed text-ink"
              >
                {inline(b.text, `q${i}`)}
              </blockquote>
            );
          case "img":
            return (
              <figure key={i} className="my-4">
                <Image
                  src={b.src}
                  alt={b.alt}
                  width={1600}
                  height={900}
                  sizes="(min-width: 800px) 760px, 100vw"
                  className="h-auto w-full rounded-2xl ring-1 ring-rule"
                />
                {b.caption ? (
                  <figcaption className="mt-3 text-center text-sm text-soft">{b.caption}</figcaption>
                ) : null}
              </figure>
            );
          case "table":
            return (
              <div key={i} className="my-2 overflow-x-auto rounded-2xl ring-1 ring-rule">
                <table className="w-full min-w-[520px] border-collapse text-left text-[16px] leading-snug">
                  <thead className="bg-paper">
                    <tr>
                      {b.head.map((c, j) => (
                        <th key={j} scope="col" className="px-4 py-3 font-semibold text-ink">
                          {inline(c, `th${i}-${j}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((row, r) => (
                      <tr key={r} className="border-t border-rule">
                        {row.map((c, j) => (
                          <td key={j} className="px-4 py-3 align-top">
                            {inline(c, `td${i}-${r}-${j}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "cta":
            return (
              <aside
                key={i}
                className="my-4 flex flex-col gap-4 rounded-2xl bg-forest p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8"
              >
                <p className="text-[18px] font-medium leading-snug">{inline(b.text, `c${i}`)}</p>
                <Link
                  href="/contact"
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-neon px-6 text-[15px] font-semibold text-forest transition-colors hover:bg-neon-active"
                >
                  Get a free audit
                  <ArrowRight size={16} weight="bold" aria-hidden />
                </Link>
              </aside>
            );
        }
      })}
    </div>
  );
}
