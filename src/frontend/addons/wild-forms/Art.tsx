import { CardArtFrame } from "@/addons/sdk";

const LEAF = "oklch(0.78 0.13 155)";

export function WildFormsArt({ className }: { className?: string }) {
  return (
    <CardArtFrame
      ground="oklch(0.2 0.04 165)"
      frame="oklch(0.5 0.1 158 / 0.5)"
      label="A paw print ringed by leaves"
      className={className}
    >
      <g fill="none" stroke="oklch(0.42 0.08 160)" strokeWidth="1">
        <circle cx="160" cy="90" r="78" />
        <circle cx="160" cy="90" r="104" />
        <circle cx="160" cy="90" r="132" />
      </g>
      <g fill="none" stroke={LEAF} strokeWidth="2.5" strokeLinecap="round">
        <path d="M108 120 C96 96 100 70 118 52" />
        <path d="M212 120 C224 96 220 70 202 52" />
        <path d="M118 52 C108 60 104 50 106 42 C114 42 120 46 118 52" />
        <path d="M202 52 C212 60 216 50 214 42 C206 42 200 46 202 52" />
        <path d="M104 92 C94 92 90 84 92 78 C100 78 104 84 104 92" />
        <path d="M216 92 C226 92 230 84 228 78 C220 78 216 84 216 92" />
      </g>
      <g fill={LEAF}>
        <ellipse cx="160" cy="104" rx="22" ry="18" />
        <ellipse cx="134" cy="78" rx="8" ry="11" />
        <ellipse cx="151" cy="66" rx="8" ry="11" />
        <ellipse cx="169" cy="66" rx="8" ry="11" />
        <ellipse cx="186" cy="78" rx="8" ry="11" />
      </g>
    </CardArtFrame>
  );
}
