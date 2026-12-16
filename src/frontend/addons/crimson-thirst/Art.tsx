import { CardArtFrame } from "@/addons/sdk";

const BLOOD = "oklch(0.62 0.19 25)";
const DUSK = "oklch(0.36 0.1 22)";

export function CrimsonThirstArt({ className }: { className?: string }) {
  return (
    <CardArtFrame
      ground="oklch(0.15 0.04 20)"
      frame="oklch(0.55 0.15 24 / 0.5)"
      label="A blood drop before a red moon"
      className={className}
    >
      <circle cx="160" cy="88" r="62" fill="oklch(0.28 0.09 22)" />
      <circle cx="160" cy="88" r="62" fill="none" stroke={BLOOD} strokeWidth="2" />
      <circle cx="160" cy="88" r="84" fill="none" stroke={DUSK} strokeWidth="1" />
      <path
        d="M160 44 C160 44 132 84 132 104 a28 28 0 0 0 56 0 C188 84 160 44 160 44 Z"
        fill={BLOOD}
      />
      <path
        d="M148 104 a12 12 0 0 0 10 12"
        fill="none"
        stroke="oklch(0.82 0.08 25)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <g stroke={DUSK} strokeWidth="1">
        <line x1="40" y1="150" x2="280" y2="150" />
        <line x1="70" y1="160" x2="250" y2="160" />
      </g>
    </CardArtFrame>
  );
}
