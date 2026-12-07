"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { entrance as entranceProps, type Entrance } from "@/lib/motion";

/**
 * Round logo chip plus an uppercase tracked label, as above each platform
 * spotlight. Pass a logo path (served as is) or an icon node.
 */
export function Eyebrow({
  logo,
  icon,
  tone = "light",
  entrance = "reveal",
  delay = 0,
  className,
  children,
}: {
  logo?: string;
  icon?: ReactNode;
  tone?: "light" | "dark";
  entrance?: Entrance;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const dark = tone === "dark";

  return (
    <motion.div
      {...entranceProps(entrance, reduce, delay)}
      className={cn("flex items-center gap-3", className)}
    >
      {(logo || icon) && (
        <span
          className={cn(
            "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border bg-white",
            dark ? "border-white/15" : "border-rule",
          )}
        >
          {logo ? (
            <Image
              src={logo}
              alt=""
              width={26}
              height={22}
              className="h-[22px] w-[26px] object-contain"
              unoptimized
            />
          ) : (
            icon
          )}
        </span>
      )}
      <span
        className={cn(
          "text-sm font-medium uppercase tracking-[0.14em]",
          dark ? "text-white/60" : "text-body",
        )}
      >
        {children}
      </span>
    </motion.div>
  );
}
