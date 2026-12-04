"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Renders email HTML in a sandboxed iframe sized to its content. No `allow-scripts`, so nothing
 * in the email can run; `allow-same-origin` only lets the page read the height. Links open in
 * a new tab (popups escape the sandbox, scripts still can't).
 */
export function EmailHtmlFrame({
  html,
  title,
  className,
  minHeight = 120,
}: {
  html: string;
  title: string;
  className?: string;
  minHeight?: number;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(minHeight);

  const measure = useCallback(() => {
    const doc = frame.current?.contentDocument;
    if (!doc?.body) return;
    setHeight(Math.max(minHeight, doc.documentElement.scrollHeight, doc.body.scrollHeight));
  }, [minHeight]);

  // Images load after the document: measure again for a moment after load.
  useEffect(() => {
    const timers = [150, 600, 1500].map((delay) => window.setTimeout(measure, delay));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [html, measure]);

  const doc = /<base\s/i.test(html)
    ? html
    : html.replace(/<head([^>]*)>/i, '<head$1><base target="_blank">').replace(/^(?![\s\S]*<head)/, '<base target="_blank">');

  return (
    <iframe
      ref={frame}
      title={title}
      srcDoc={doc}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="no-referrer"
      onLoad={measure}
      style={{ height }}
      className={cn("block w-full rounded-xl border-0 bg-white", className)}
    />
  );
}
