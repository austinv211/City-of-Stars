import type { CSSProperties, ReactNode } from "react";
import type { BurstParticle } from "./burstSet";
import "./burst.css";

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
