"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * Tabs whose active value follows the URL hash, so server actions that redirect to
 * `/admin/clients/<id>#payments` land on the right tab.
 */
export function HashTabs({
  tabs,
  defaultValue,
  children,
}: {
  tabs: { value: string; label: string; count?: number }[];
  defaultValue: string;
  children: ReactNode;
}) {
  const [value, setValue] = useState(defaultValue);

  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.slice(1);
      if (tabs.some((tab) => tab.value === hash)) setValue(hash);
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
