import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The card art spec (docs/references/addons.md): 16:9, one hue on a dark
 * ground, the emblem centred, a 1px inset frame 10px in. An add-on's Art
 * draws its emblem as an SVG with a 320×180 viewBox inside this frame.
 */
export function CardArtFrame({
  ground,
  frame,
  label,
  className,
  children,
}: {
  /** The ground colour, an oklch() string. */
  ground: string;
  /** The inset frame's colour. */
  frame: string;
  /** What the art shows, for screen readers. */
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn("relative aspect-video w-full overflow-hidden", className)}
      style={{ background: ground }}
    >
      <svg
        viewBox="0 0 320 180"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
        role="img"
        aria-label={label}
      >
        {children}
      </svg>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 border"
        style={{ borderColor: frame }}
      />
    </div>
  );
}
