"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Image from "next/image";
import { useReducedMotion } from "framer-motion";
import { crewGroup } from "@/data/crew";
import { hero } from "@/data/site-copy";
import type { HeroScene } from "./scene";

/**
 * The 3D scene behind the homepage hero copy. three.js loads separately, so
 * the headline never waits for it. Without WebGL the crew's group photo
 * stands in.
 */
export function HeroStage({
  word,
  copyRef,
}: {
  /** Index of the headline word showing now. */
  word: number;
  /** The hero copy; the crew stands right below it. */
  copyRef: RefObject<HTMLElement | null>;
}) {
  const reduce = useReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HeroScene | null>(null);
  const wordRef = useRef(word);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    // A canvas can't get a new WebGL context after dispose, so make one per run.
    const canvas = document.createElement("canvas");
    canvas.className = "block h-full w-full";
    host.appendChild(canvas);

    import("./scene")
      .then(({ createHeroScene }) =>
        createHeroScene({
          canvas,
          words: hero.headlineRotations,
          still: Boolean(reduce),
          copyBottom: () =>
            (copyRef.current?.getBoundingClientRect().bottom ?? 0) - canvas.getBoundingClientRect().top,
        }),
      )
      .then((scene) => {
        if (cancelled) return scene.dispose();
        sceneRef.current = scene;
        scene.setWord(wordRef.current);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
      canvas.remove();
    };
  }, [reduce, copyRef]);

  useEffect(() => {
    wordRef.current = word;
    sceneRef.current?.setWord(word);
  }, [word]);

  return (
    <div ref={hostRef} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 top-16">
      {failed && (
        <Image
          src={crewGroup.poster}
          alt=""
          width={crewGroup.posterWidth}
          height={crewGroup.posterHeight}
          sizes="(min-width: 640px) 100vw, 200vw"
          className="absolute bottom-0 left-1/2 h-auto w-[200vw] max-w-none -translate-x-1/2 sm:w-[min(100vw,1400px)]"
        />
      )}
    </div>
  );
}
