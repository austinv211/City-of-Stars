import { CardArtFrame } from "@/addons/sdk";

export function ExampleArt({ className }: { className?: string }) {
  return (
    <CardArtFrame
      ground="oklch(0.1861 0.0127 222.3)"
      frame="oklch(0.6554 0.1151 214.5 / 0.4)"
      label="A puzzle piece on a grid"
      className={className}
    >
      <g stroke="oklch(0.26 0.02 220)" strokeWidth="1">
        <line x1="0" y1="45" x2="320" y2="45" />
        <line x1="0" y1="90" x2="320" y2="90" />
        <line x1="0" y1="135" x2="320" y2="135" />
        <line x1="80" y1="0" x2="80" y2="180" />
        <line x1="160" y1="0" x2="160" y2="180" />
        <line x1="240" y1="0" x2="240" y2="180" />
      </g>
      <path
        d="M128 60 h18 a10 10 0 1 1 20 0 h18 v18 a10 10 0 1 0 0 20 v18 h-56 Z"
        fill="none"
        stroke="oklch(0.6554 0.1151 214.5)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </CardArtFrame>
  );
}
