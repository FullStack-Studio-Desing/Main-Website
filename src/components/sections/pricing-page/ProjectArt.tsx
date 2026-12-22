import Image from "next/image";
import type { ReactNode } from "react";
import type { ProjectArt as Art } from "@/data/pricing-page";
import { clientApp } from "@/data/site-copy";
import { cn } from "@/lib/utils";

function Browser({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "absolute inset-x-[9%] bottom-0 top-[16%] overflow-hidden rounded-t-2xl bg-white shadow-[0_24px_60px_-20px_rgba(18,35,20,0.45)]",
        className,
      )}
    >
      <div className="flex h-7 items-center gap-1.5 bg-ink px-3.5">
        <i className="h-2 w-2 rounded-full bg-neon" />
        <i className="h-2 w-2 rounded-full bg-white/40" />
        <i className="h-2 w-2 rounded-full bg-white/40" />
      </div>
      {children}
    </div>
  );
}

const bar = "block rounded-full";

function Landing() {
  return (
    <Browser className="inset-x-[16%]">
      <div className="flex flex-col items-center px-6 pt-7">
        <i className={cn(bar, "h-4 w-4/5 bg-ink")} />
        <i className={cn(bar, "mt-2 h-4 w-3/5 bg-leaf")} />
        <i className={cn(bar, "mt-4 h-2 w-2/3 bg-rule")} />
        <div className="mt-5 flex w-full max-w-[260px] gap-2 rounded-full bg-paper p-1.5 ring-1 ring-rule">
          <i className="h-7 flex-1" />
          <i className={cn(bar, "h-7 w-2/5 bg-neon")} />
        </div>
      </div>
    </Browser>
  );
}

function Site() {
  return (
    <Browser>
      <div className="flex items-center justify-between px-5 pt-4">
        <i className={cn(bar, "h-3 w-12 bg-ink")} />
        <span className="flex items-center gap-2.5">
          <i className={cn(bar, "h-1.5 w-7 bg-sage")} />
          <i className={cn(bar, "h-1.5 w-7 bg-sage")} />
          <i className={cn(bar, "h-1.5 w-7 bg-sage")} />
          <i className={cn(bar, "h-4 w-10 bg-neon")} />
        </span>
      </div>
      <div className="grid grid-cols-[1.1fr_1fr] gap-5 px-5 pt-5">
        <div>
          <i className={cn(bar, "h-3.5 w-full bg-ink")} />
          <i className={cn(bar, "mt-2 h-3.5 w-3/4 bg-ink")} />
          <i className={cn(bar, "mt-3.5 h-1.5 w-full bg-rule")} />
          <i className={cn(bar, "mt-1.5 h-1.5 w-4/5 bg-rule")} />
        </div>
        <i className="block h-[76px] rounded-xl bg-leaf" />
      </div>
      <div className="grid grid-cols-3 gap-3 px-5 pt-4">
        <i className="block h-20 rounded-xl bg-paper" />
        <i className="block h-20 rounded-xl bg-mint" />
        <i className="block h-20 rounded-xl bg-paper" />
      </div>
    </Browser>
  );
}

function Store() {
  return (
    <Browser>
      <div className="grid grid-cols-3 gap-3 px-5 pt-5">
        {["bg-mint", "bg-paper", "bg-mint"].map((tone, i) => (
          <div key={i}>
            <span className={cn("flex h-24 items-end justify-center rounded-xl pb-3", tone)}>
              <i
                className={cn(
                  "block",
                  i === 0 && "h-14 w-9 rounded-t-full rounded-b-md bg-leaf",
                  i === 1 && "h-12 w-12 rounded-full bg-ink",
                  i === 2 && "h-10 w-14 rounded-lg bg-moss",
                )}
              />
            </span>
            <i className={cn(bar, "mt-3 h-2 w-4/5 bg-ink")} />
            <i className={cn(bar, "mt-2 h-2 w-2/5 bg-sage")} />
            <i className={cn(bar, "mt-3 h-6 w-full", i === 0 ? "bg-neon" : "bg-rule")} />
          </div>
        ))}
      </div>
    </Browser>
  );
}

/** Real screens from the studio's own client app. */
function App() {
  const screens = ["projects", "home", "payments"].map((id) => clientApp.screens.find((s) => s.id === id)!);
  return (
    <div className="absolute inset-x-0 top-[12%] flex justify-center">
      {screens.map((screen, i) => (
        <Image
          key={screen.id}
          src={screen.src}
          alt=""
          width={705}
          height={1440}
          sizes="170px"
          className={cn("h-auto w-[36%] max-w-[170px]", i === 1 ? "relative z-10" : "mt-9", i === 0 && "-mr-[7%]", i === 2 && "-ml-[7%]")}
        />
      ))}
    </div>
  );
}

const art = { landing: Landing, site: Site, store: Store, app: App } as const;

/** Decorative picture of what gets built, at the top of a one-time package card. */
export function ProjectArt({ kind }: { kind: Art }) {
  const Drawing = art[kind];
  return (
    <div aria-hidden className="relative h-[220px] overflow-hidden rounded-[20px] bg-mint sm:h-[250px]">
      <Drawing />
    </div>
  );
}
