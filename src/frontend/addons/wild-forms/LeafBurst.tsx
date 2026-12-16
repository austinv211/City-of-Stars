import type { CSSProperties } from "react";
import type { Leaf } from "./leaves";

/** The leaf burst's leaves around the portrait's centre (decision 0056). */
export function Leaves({ leaves }: { leaves: Leaf[] }) {
  return (
    <div aria-hidden="true" className="absolute left-1/2 top-1/2 h-0 w-0">
      {leaves.map((leaf, i) => (
        <svg
          key={i}
          data-leaf
          className="wf-leaf"
          width={leaf.width}
          height={leaf.height}
          viewBox="0 0 16 10"
          style={
            {
              margin: `${String(-leaf.height / 2)}px 0 0 ${String(-leaf.width / 2)}px`,
              "--wf-angle": `${String(leaf.angle)}deg`,
              "--wf-spin": `${String(leaf.spin)}deg`,
              "--wf-from": `${String(leaf.from)}px`,
              "--wf-cover": `${String(leaf.cover)}px`,
              "--wf-to": `${String(leaf.to)}px`,
              "--wf-delay": `${String(leaf.delay)}ms`,
            } as CSSProperties
          }
        >
          <path
            d="M0.5 5C3.5-.5 11.5-.5 15.5 5 11.5 10.5 3.5 10.5.5 5Z"
            fill={leaf.colour}
          />
          <path
            d="M2 5h11"
            stroke="oklch(0.25 0.05 150)"
            strokeWidth="0.8"
            strokeLinecap="round"
            opacity="0.55"
          />
        </svg>
      ))}
    </div>
  );
}
