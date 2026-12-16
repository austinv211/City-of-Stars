import type { CSSProperties, ReactNode } from "react";
import "./burst.css";

/** One particle of a burst: its size and path through the scene. */
export interface BurstParticle {
  width: number;
  height: number;
  /** Angle around the portrait, in degrees. */
  angle: number;
  spin: number;
  /** Distance from the centre at the start, when covering, and at the end. */
  from: number;
  cover: number;
  to: number;
  delay: number;
  colour: string;
}

/** A fixed jitter, not Math.random, so every play is the same scene. */
export const jitter = (i: number, n: number) => ((i * 7919 + n * 104729) % 97) / 97;

const tenth = (n: number) => Math.round(n * 10) / 10;

/**
 * A burst's particles, `scale` 1 for the sheet's 128 px portrait. `aspect`
 * is height over width; colours cycle unless `colourOf` picks them.
 */
export function burstSet(
  count: number,
  scale: number,
  {
    colours,
    aspect,
    colourOf,
  }: { colours: string[]; aspect: number; colourOf?: (i: number) => string },
): BurstParticle[] {
  return Array.from({ length: count }, (_, i) => {
    const width = tenth((18 + jitter(i, 1) * 12) * scale);
    return {
      width,
      height: tenth(width * aspect),
      angle: Math.round((360 / count) * i + jitter(i, 2) * 20),
      spin: Math.round(jitter(i, 3) * 360),
      from: Math.round((70 + jitter(i, 4) * 20) * scale),
      cover: Math.round((8 + jitter(i, 5) * 40) * scale),
      to: Math.round((95 + jitter(i, 6) * 45) * scale),
      delay: Math.round(jitter(i, 7) * 90),
      colour: colourOf?.(i) ?? colours[i % colours.length],
    };
  });
}

/**
 * The transition kit's burst round a portrait's centre (decisions 0056,
 * 0080): each particle is an SVG drawn by `shape` in `viewBox`.
 */
export function Burst({
  particles,
  viewBox,
  shape,
}: {
  particles: BurstParticle[];
  viewBox: string;
  shape: (p: BurstParticle) => ReactNode;
}) {
  return (
    <div aria-hidden="true" className="absolute left-1/2 top-1/2 h-0 w-0">
      {particles.map((p, i) => (
        <svg
          key={i}
          data-particle
          className="addon-burst-particle"
          width={p.width}
          height={p.height}
          viewBox={viewBox}
          style={
            {
              margin: `${String(-p.height / 2)}px 0 0 ${String(-p.width / 2)}px`,
              "--burst-angle": `${String(p.angle)}deg`,
              "--burst-spin": `${String(p.spin)}deg`,
              "--burst-from": `${String(p.from)}px`,
              "--burst-cover": `${String(p.cover)}px`,
              "--burst-to": `${String(p.to)}px`,
              "--burst-delay": `${String(p.delay)}ms`,
            } as CSSProperties
          }
        >
          {shape(p)}
        </svg>
      ))}
    </div>
  );
}
