import { Burst } from "@/addons/sdk";
import type { Leaf } from "./leaves";

/** The leaf burst's leaves around the portrait's centre (decision 0056). */
export function Leaves({ leaves }: { leaves: Leaf[] }) {
  return (
    <Burst
      particles={leaves}
      viewBox="0 0 16 10"
      shape={(leaf) => (
        <>
          <path d="M0.5 5C3.5-.5 11.5-.5 15.5 5 11.5 10.5 3.5 10.5.5 5Z" fill={leaf.colour} />
          <path
            d="M2 5h11"
            stroke="oklch(0.25 0.05 150)"
            strokeWidth="0.8"
            strokeLinecap="round"
            opacity="0.55"
          />
        </>
      )}
    />
  );
}
