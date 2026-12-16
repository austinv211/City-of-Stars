import { Sparkle } from "lucide-react";
import { groupOf } from "./groups";
import { GOLD } from "./presets";

const SPARKS = [
  "left-1/2 -top-[6%] -translate-x-1/2",
  "left-[4%] bottom-[2%]",
  "right-[4%] bottom-[2%]",
];

/** The crest's three sparks, drawn over the frame. */
export function CrestSparks() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      {SPARKS.map((at) => (
        <Sparkle
          key={at}
          className={`absolute h-[18%] w-[18%] ${at}`}
          style={{ color: GOLD, fill: GOLD }}
          strokeWidth={1.5}
        />
      ))}
    </span>
  );
}

/**
 * A hybrid keeps the character's own portrait (decision 0059): ringed in the
 * creature's colour, with its sigil in a gold badge, named for screen readers.
 */
export function HybridMark({
  creature,
  name,
  round,
}: {
  creature: string;
  name: string;
  round: boolean;
}) {
  const group = groupOf(creature);
  const hue = String(group.hue);
  return (
    <span className="pointer-events-none absolute inset-0">
      <span
        className={
          round ? "absolute inset-0 rounded-full border-2" : "absolute inset-0 border-2"
        }
        style={{ borderColor: `oklch(0.62 0.13 ${hue})` }}
      />
      <span
        role="img"
        aria-label={name}
        data-sigil={group.name}
        className="absolute -bottom-[4%] -right-[4%] flex h-[36%] w-[36%] items-center justify-center rounded-full border-2"
        style={{ borderColor: GOLD, background: `oklch(0.22 0.05 ${hue})` }}
      >
        <group.Icon aria-hidden className="h-3/5 w-3/5" style={{ color: GOLD }} />
      </span>
    </span>
  );
}
