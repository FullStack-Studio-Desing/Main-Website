"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";

const TYPE_MS = 42;
const DELETE_MS = 28;
const HOLD_MS = 2000;
const GAP_MS = 320;

type Props = {
  phrases: readonly string[];
  className?: string;
  /** Called with the phrase's index as it starts typing. */
  onPhrase?: (index: number) => void;
};

/**
 * Neon typewriter that types / deletes between rotating phrases.
 * Reduced motion: shows the first phrase with no typing loop. The loop pauses
 * while the headline is off screen. Screen readers get the first phrase once
 * instead of a live announcement every few seconds.
 */
export function HeroTypewriter({ phrases, className, onPhrase }: Props) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref);
  const list = phrases.length > 0 ? phrases : ["actually sell"];

  const [index, setIndex] = useState(0);
  const [chars, setChars] = useState(list[0].length);
  const [phase, setPhase] = useState<"typing" | "holding" | "deleting">(
    "holding",
  );

  const phrase = list[index % list.length];
  // Same markup with and without reduced motion so hydration always matches;
  // reduced motion just never starts the loop and hides the caret.
  const visible = reduce ? list[0] : phrase.slice(0, chars);

  useEffect(() => {
    onPhrase?.(index % list.length);
  }, [index, list.length, onPhrase]);

  useEffect(() => {
    if (reduce || !inView) return;

    let timer: ReturnType<typeof setTimeout>;

    if (phase === "holding") {
      timer = setTimeout(() => setPhase("deleting"), HOLD_MS);
    } else if (phase === "deleting") {
      if (chars > 0) {
        timer = setTimeout(() => setChars((c) => c - 1), DELETE_MS);
      } else {
        timer = setTimeout(() => {
          setIndex((i) => (i + 1) % list.length);
          setPhase("typing");
        }, GAP_MS);
      }
    } else if (phase === "typing") {
      if (chars < phrase.length) {
        timer = setTimeout(() => setChars((c) => c + 1), TYPE_MS);
      } else {
        setPhase("holding");
      }
    }

    return () => clearTimeout(timer);
  }, [reduce, inView, phase, chars, phrase, list.length]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{list[0]}.</span>
      <span aria-hidden="true" className="whitespace-pre">
        {visible}
        {visible ? "." : ""}
        <span className="hero-type-caret motion-reduce:hidden ml-[0.06em] inline-block h-[0.82em] w-[0.08em] translate-y-[0.06em] bg-current align-baseline" />
      </span>
    </span>
  );
}
