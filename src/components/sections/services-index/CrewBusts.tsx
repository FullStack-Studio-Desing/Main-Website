import { CrewMascot } from "@/components/graphics/CrewMascot";
import { crewIds, type CrewId } from "@/data/crew";
import { cn } from "@/lib/utils";

/** Round head-and-shoulders avatars, overlapping left to right. */
export function CrewBusts({
  ids,
  size,
  overlap,
  ring = "#ffffff",
  sizes,
  className,
}: {
  ids: readonly CrewId[];
  /** Tailwind width classes for one avatar, e.g. "w-14". */
  size: string;
  /** Tailwind negative margin for every avatar after the first, e.g. "-ml-4". */
  overlap: string;
  /** Ring colour around each avatar. */
  ring?: string;
  /** next/image sizes for one avatar (the bust image renders at 1.8x the box). */
  sizes: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center", className)}>
      {ids.map((id, i) => (
        <span
          key={id}
          className={cn(
            "relative block shrink-0 rounded-full bg-white",
            size,
            i > 0 && overlap,
          )}
          style={{ zIndex: ids.length - i, boxShadow: `0 0 0 3px ${ring}` }}
        >
          <CrewMascot
            character={id}
            crop="bust"
            alt=""
            sizes={sizes}
            className="rounded-full"
          />
        </span>
      ))}
    </div>
  );
}

/** Resolves a service mascot: one character, or the whole crew for "group". */
export function mascotIds(mascot: CrewId | "group"): readonly CrewId[] {
  return mascot === "group" ? crewIds : [mascot];
}
