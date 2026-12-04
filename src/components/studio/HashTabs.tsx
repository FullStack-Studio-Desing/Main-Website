"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * Tabs whose active value follows the URL hash, so server actions that redirect to
 * `/admin/clients/<id>#payments` land on the right tab. A tab can claim extra hashes
 * (`aliases`), e.g. the sections inside it; landing on one scrolls to that section.
 */
export function HashTabs({
  tabs,
  defaultValue,
  children,
}: {
  tabs: { value: string; label: string; count?: number; aliases?: string[] }[];
  defaultValue: string;
  children: ReactNode;
}) {
  const [value, setValue] = useState(defaultValue);
  // Server refreshes hand in new `tabs` and rerun the effect; scroll only once per hash.
  const scrolledTo = useRef("");

  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.slice(1);
      const tab = tabs.find((item) => item.value === hash || item.aliases?.includes(hash));
      if (!tab) return;
      setValue(tab.value);
      if (tab.value !== hash && scrolledTo.current !== hash) {
        scrolledTo.current = hash;
        // Wait for the tab's content to mount, then bring the section into view.
        requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [tabs]);

  return (
    <Tabs
      value={value}
      onValueChange={(next) => {
        setValue(next);
        scrolledTo.current = "";
        window.history.replaceState(null, "", `#${next}`);
      }}
    >
      <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {/* Segmented control from the client app. */}
        <TabsList className="h-auto w-max rounded-full p-1">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="group h-9 gap-1.5 rounded-full px-4 text-sm data-[state=active]:font-semibold data-[state=active]:shadow-sm dark:data-[state=active]:bg-secondary"
            >
              {tab.label}
              {tab.count ? (
                <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-foreground/10 px-1.5 text-[11px] font-bold tabular-nums text-muted-foreground group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground">
                  {tab.count}
                </span>
              ) : null}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {children}
    </Tabs>
  );
}
