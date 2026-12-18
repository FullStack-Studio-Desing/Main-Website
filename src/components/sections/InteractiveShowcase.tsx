"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  Cube,
  Play,
  X,
} from "@phosphor-icons/react";
import {
  interactiveFilters,
  interactiveShowcase,
  type InteractiveFilterId,
} from "@/data/site-copy";
import { btnPrimary } from "@/components/buttons";
import { CtaPair } from "@/components/brand/CtaPair";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { Eyebrow } from "@/components/brand/Eyebrow";
import { EASE_OUT, reveal } from "@/lib/motion";
import { cn } from "@/lib/utils";

type Example = (typeof interactiveShowcase.examples)[number];

const IN_VIEW_THRESHOLD = 0.01;

/** Reads the system motion preference after mount so playback stays off when it is reduce. */
function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState<boolean | null>(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduce;
}

/**
 * Muted looping preview. Loads and plays once the card is in view, unless
 * reduced motion is on or the browser blocks playback.
 */
function LoopingPreview({
  src,
  poster,
  play,
  onPlayingChange,
  onBlockedChange,
}: {
  src: string;
  poster: string;
  play: boolean;
  onPlayingChange: (playing: boolean) => void;
  onBlockedChange: (blocked: boolean) => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const playRef = useRef(play);
  const [ready, setReady] = useState(false);
  const [broken, setBroken] = useState(false);
  const [loaded, setLoaded] = useState(false);
  playRef.current = play;

  useEffect(() => {
    if (play) setLoaded(true);
  }, [play]);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    if (!play || broken) {
      video.pause();
      onPlayingChange(false);
      return;
    }
    let cancelled = false;
    const start = () => {
      if (cancelled) return;
      void video.play().then(
        () => {
          if (cancelled) return;
          onBlockedChange(false);
          onPlayingChange(true);
        },
        () => {
          if (cancelled) return;
          onPlayingChange(false);
          onBlockedChange(true);
        },
      );
    };
    if (video.readyState >= 2) start();
    else video.addEventListener("loadeddata", start, { once: true });
    return () => {
      cancelled = true;
      video.removeEventListener("loadeddata", start);
    };
  }, [play, broken, src, loaded, onPlayingChange, onBlockedChange]);

  useEffect(() => {
    const onHide = () => {
      const video = ref.current;
      if (!video) return;
      if (document.hidden) {
        video.pause();
        onPlayingChange(false);
        return;
      }
      if (play && !broken) {
        void video.play().then(
          () => {
            onBlockedChange(false);
            onPlayingChange(true);
          },
          () => {
            onPlayingChange(false);
            onBlockedChange(true);
          },
        );
      }
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [play, broken, onPlayingChange, onBlockedChange]);

  return (
    <>
      <Image
        src={poster}
        alt=""
        fill
        sizes="(min-width: 1280px) 420px, (min-width: 640px) 50vw, 100vw"
        className={cn(
          "object-cover transition-opacity duration-300",
          play && ready && !broken ? "opacity-0" : "opacity-100",
        )}
      />
      {loaded && !broken && (
        <video
          ref={ref}
          src={src}
          poster={poster}
          autoPlay={play}
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          aria-hidden
          onLoadedData={() => setReady(true)}
          onPlaying={() => {
            setReady(true);
            onBlockedChange(false);
            onPlayingChange(true);
          }}
          onPause={() => {
            onPlayingChange(false);
            requestAnimationFrame(() => {
              const video = ref.current;
              if (!video) return;
              if (playRef.current && !document.hidden && video.paused) onBlockedChange(true);
            });
          }}
          onError={() => {
            setBroken(true);
            onPlayingChange(false);
            onBlockedChange(true);
          }}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-300",
            ready ? "opacity-100" : "opacity-0",
          )}
        />
      )}
    </>
  );
}

function StyleCard({
  example,
  allowPlayback,
  onOpen,
}: {
  example: Example;
  allowPlayback: boolean;
  onOpen: () => void;
}) {
  const reduce = usePrefersReducedMotion();
  const frameRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: [0, IN_VIEW_THRESHOLD, 0.5, 1] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const play = allowPlayback && reduce === false && inView;
  const showPlay = reduce === true || blocked;

  return (
    <motion.li
      layout={reduce !== true}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={reduce ? { duration: 0 } : { duration: 0.45, ease: EASE_OUT }}
      className="min-w-0"
    >
      <button
        type="button"
        onClick={onOpen}
        className="group block w-full rounded-panel text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon"
        aria-label={`${example.name}, ${example.category} style concept. ${example.style}`}
      >
        <div
          ref={frameRef}
          className={cn(
            "relative aspect-video overflow-hidden rounded-panel bg-black ring-1 ring-white/10 transition duration-300",
            "group-hover:ring-neon/80 group-focus-visible:ring-neon",
            playing && "ring-neon/70",
          )}
        >
          <LoopingPreview
            src={example.video}
            poster={example.poster}
            play={play}
            onPlayingChange={setPlaying}
            onBlockedChange={setBlocked}
          />
          <span className="absolute left-3 top-3 rounded-full bg-forest/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
            Style concept
          </span>
          <span
            className={cn(
              "pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-300",
              showPlay && !playing ? "opacity-100" : "opacity-0",
            )}
          >
            <span className="grid h-14 w-14 place-items-center rounded-full bg-neon text-forest shadow-cinematic-glow transition-transform duration-300 group-hover:scale-105">
              <Play size={22} weight="fill" aria-hidden />
            </span>
          </span>
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-neon">
          {example.category}
        </p>
        <h3 className="mt-1 font-display text-[28px] uppercase leading-[0.95] tracking-[-0.01em] text-white sm:text-[32px]">
          {example.name}
        </h3>
        <p className="mt-2 text-base leading-snug text-white/70">{example.style}</p>
      </button>
    </motion.li>
  );
}

function PreviewDialog({
  example,
  onPrev,
  onNext,
  showNav,
}: {
  example: Example;
  onPrev: () => void;
  onNext: () => void;
  showNav: boolean;
}) {
  const reduce = usePrefersReducedMotion();
  const [optIn, setOptIn] = useState(false);
  const play = reduce === false || optIn;

  useEffect(() => {
    setOptIn(false);
  }, [example.id]);

  function startPlayback(video: HTMLVideoElement) {
    if (!play || !video.paused) return;
    void video.play().catch(() => {});
  }

  const navButton =
    "grid h-11 w-11 place-items-center rounded-full bg-forest text-white shadow-[0_8px_24px_rgba(0,0,0,0.45)] ring-2 ring-white hover:bg-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon";

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[80] bg-forest/80 backdrop-blur-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
      <Dialog.Content
        className="fixed left-1/2 top-1/2 z-[81] grid max-h-[calc(100dvh-1.5rem)] w-[min(1120px,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-shell bg-[#0c1a0e] text-white shadow-2xl ring-1 ring-white/15 focus:outline-none lg:max-h-[min(920px,calc(100dvh-2rem))] lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,380px)] lg:grid-rows-1"
        onCloseAutoFocus={() => {
          document.body.style.pointerEvents = "";
        }}
        onKeyDown={(event) => {
          if (!showNav) return;
          if (event.key === "ArrowRight") {
            event.preventDefault();
            onNext();
          } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            onPrev();
          }
        }}
      >
        <div className="relative flex items-center justify-center bg-black">
          {play ? (
            <video
              key={example.id}
              src={example.video}
              poster={example.poster}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              disablePictureInPicture
              onLoadedData={(event) => startPlayback(event.currentTarget)}
              onCanPlay={(event) => startPlayback(event.currentTarget)}
              className="max-h-[38vh] w-full object-contain lg:max-h-[min(78vh,820px)]"
            />
          ) : (
            <Image
              src={example.poster}
              alt=""
              width={1200}
              height={630}
              className="max-h-[38vh] w-full object-contain lg:max-h-[min(78vh,820px)]"
            />
          )}
          {!play && (
            <button
              type="button"
              onClick={() => setOptIn(true)}
              className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-action bg-neon px-4 py-2 text-sm font-medium text-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white"
            >
              <Play size={16} weight="fill" aria-hidden />
              Play preview
            </button>
          )}
          {showNav && (
            <div className="absolute bottom-3 left-3 flex gap-2">
              <button type="button" onClick={onPrev} className={navButton} aria-label="Previous style concept">
                <ArrowLeft size={18} weight="bold" aria-hidden />
              </button>
              <button type="button" onClick={onNext} className={navButton} aria-label="Next style concept">
                <ArrowRight size={18} weight="bold" aria-hidden />
              </button>
            </div>
          )}
        </div>

        <div className="flex min-h-0 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-6 sm:px-8 sm:pt-8">
            <span className="inline-flex w-fit items-center rounded-full bg-neon px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-forest">
              Style concept
            </span>
            <Dialog.Title className="mt-4 pr-10 font-display text-[36px] uppercase leading-[0.95] tracking-[-0.02em] text-white sm:text-[44px]">
              {example.name}
            </Dialog.Title>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-neon">
              {example.category}
            </p>
            <Dialog.Description className="mt-4 text-lg leading-snug text-white/80">
              {example.style}
            </Dialog.Description>
            <p className="mt-4 text-sm leading-relaxed text-white/55">
              Illustrative example of a site we can build. Not a past client project.
            </p>
            <a
              href={example.reference}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-white/80 underline decoration-white/30 underline-offset-4 hover:text-neon"
            >
              View the style reference
              <ArrowSquareOut size={16} aria-hidden />
            </a>
          </div>
          <div className="shrink-0 px-6 pb-6 pt-4 sm:px-8 sm:pb-8">
            <Link
              href={interactiveShowcase.ctaHref}
              className={cn(btnPrimary, "h-14 min-h-14 w-full")}
            >
              Book a call
              <ArrowRight size={18} weight="bold" aria-hidden />
            </Link>
          </div>
        </div>

        <Dialog.Close
          className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full bg-forest text-white shadow-[0_8px_24px_rgba(0,0,0,0.45)] ring-2 ring-white hover:bg-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon"
          aria-label="Close preview"
        >
          <X size={18} weight="bold" aria-hidden />
        </Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  );
}

/**
 * Concept gallery for motion, 3D, and interactive websites. Framed as styles
 * we can build, with a clear note that the previews are not client work.
 */
export function InteractiveShowcase() {
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<InteractiveFilterId>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const visible = interactiveShowcase.examples.filter(
    (example) => filter === "all" || example.filter === filter,
  );
  const openIndex = visible.findIndex((example) => example.id === openId);
  const openExample = openIndex >= 0 ? visible[openIndex] : null;

  function step(delta: number) {
    if (!visible.length || openIndex < 0) return;
    const next = (openIndex + delta + visible.length) % visible.length;
    const example = visible[next];
    if (example) setOpenId(example.id);
  }

  return (
    <section
      id={interactiveShowcase.id}
      aria-labelledby="interactive-websites-heading"
      className="relative scroll-mt-24 overflow-hidden bg-forest py-20 text-white sm:py-24 lg:py-32"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[55%]"
        style={{
          background:
            "radial-gradient(ellipse 60% 70% at 70% 0%, rgba(104,239,63,0.16) 0%, transparent 70%)",
        }}
      />

      <div className="relative mx-auto max-w-[1360px] px-6 sm:px-10">
        <Eyebrow
          tone="dark"
          icon={<Cube size={20} weight="duotone" className="text-neon" aria-hidden />}
        >
          {interactiveShowcase.eyebrow}
        </Eyebrow>
        <DisplayHeading
          id="interactive-websites-heading"
          tone="dark"
          emphasis={interactiveShowcase.headlineEmphasis}
          delay={0.05}
          className="mt-6 max-w-[12em]"
        >
          {interactiveShowcase.headline}
        </DisplayHeading>
        <motion.p
          {...reveal(reduce, 0.1)}
          className="mt-6 max-w-[40rem] text-xl leading-snug text-white/80 sm:text-2xl"
        >
          {interactiveShowcase.intro}
        </motion.p>
        <motion.p {...reveal(reduce, 0.14)} className="mt-4 max-w-[46rem] text-base leading-relaxed text-white/55">
          {interactiveShowcase.note}{" "}
          Previews reference designs on{" "}
          <a
            href={interactiveShowcase.sourceHref}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-white/80 underline decoration-white/30 underline-offset-4 hover:text-neon"
          >
            {interactiveShowcase.sourceLabel}
          </a>
          .
        </motion.p>

        <motion.div
          {...reveal(reduce, 0.18)}
          className="-mx-6 mt-8 overflow-x-auto px-6 [scrollbar-width:none] sm:mx-0 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          <div role="tablist" aria-label="Filter style concepts" className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
            {interactiveFilters.map((item) => {
              const selected = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`interactive-filter-${item.id}`}
                  aria-selected={selected}
                  aria-controls="interactive-website-grid"
                  onClick={() => setFilter(item.id)}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neon",
                    selected
                      ? "bg-neon text-forest"
                      : "bg-white/[0.08] text-white/80 ring-1 ring-white/10 hover:bg-white/[0.14]",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </motion.div>

        <ul
          id="interactive-website-grid"
          role="tabpanel"
          aria-labelledby={`interactive-filter-${filter}`}
          className="mt-8 grid list-none grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {visible.map((example) => (
              <StyleCard
                key={example.id}
                example={example}
                allowPlayback={openExample == null}
                onOpen={() => setOpenId(example.id)}
              />
            ))}
          </AnimatePresence>
        </ul>

        <CtaPair
          tone="dark"
          stack
          primary={{ label: interactiveShowcase.cta, href: interactiveShowcase.ctaHref }}
          secondary={{ label: interactiveShowcase.secondaryCta, href: interactiveShowcase.secondaryHref }}
          delay={0.1}
          className="mt-14"
        />
      </div>

      <Dialog.Root open={openExample != null} onOpenChange={(open) => !open && setOpenId(null)}>
        {openExample && (
          <PreviewDialog
            example={openExample}
            showNav={visible.length > 1}
            onPrev={() => step(-1)}
            onNext={() => step(1)}
          />
        )}
      </Dialog.Root>
    </section>
  );
}
