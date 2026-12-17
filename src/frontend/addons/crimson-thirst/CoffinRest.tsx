import { useEffect, useId, useState, type CSSProperties } from "react";
import { Icon } from "lucide-react";
import { flowerRoseSingle } from "@lucide/lab";
import {
  SkipButton,
  useCampaignSignal,
  useReducedMotion,
  type PortraitSize,
} from "@/addons/sdk";
import { COFFIN, CRIMSON } from "./meta";
import "./coffin.css";

/** 3.2 s, Wild Forms' long rest; 0.9 s with reduced motion (decision 0084). */
const restMs = (reduced: boolean) => (reduced ? 900 : 3200);

/** A signal can come from any screen, so only a well-formed one plays. */
function restedHere(data: unknown, characterId: string): boolean {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as Record<string, unknown>).characterId === characterId
  );
}

/** Plays the coffin when the campaign hears this vampire rested (0085). */
function useCoffin(campaignId: string, characterId: string, reduced: boolean) {
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(false);
  useCampaignSignal(campaignId, COFFIN, (data) => {
    if (!restedHere(data, characterId)) return;
    setRun((r) => r + 1);
    setPlaying(true);
  });
  useEffect(() => {
    if (!playing) return;
    const end = setTimeout(() => {
      setPlaying(false);
    }, restMs(reduced));
    return () => {
      clearTimeout(end);
    };
  }, [playing, run, reduced]);
  return {
    playing,
    run,
    said: run > 0 ? "Long rest, in the coffin." : "",
    skip: () => {
      setPlaying(false);
    },
  };
}

/**
 * The coffin rest over a vampire's portrait (R10, decisions 0084, 0089):
 * crimson velvet covers the portrait, a brass-rimmed coffin lid with a rose
 * slides down inside the frame, lands, rests and lifts; at sheet size two
 * candles flicker beside it. With reduced motion it all shows still.
 */
export function CoffinRest({
  campaignId,
  characterId,
  size,
  round,
}: {
  campaignId: string;
  characterId: string;
  size: PortraitSize;
  round: boolean;
}) {
  const reduced = useReducedMotion();
  const coffin = useCoffin(campaignId, characterId, reduced);
  const style = { "--ct-rest": `${String(restMs(reduced))}ms` } as CSSProperties;
  // The app stills every animation on its last frame, which is invisible:
  // with reduced motion the scene is drawn without them (#50).
  const moving = !reduced;
  const detailed = size === "sheet";
  return (
    <>
      {coffin.playing && (
        <div
          key={coffin.run}
          data-rest="coffin"
          className={`pointer-events-none absolute inset-0 overflow-hidden${round ? " rounded-full" : ""}`}
          style={style}
        >
          <div className={`absolute inset-0${moving ? " ct-night" : ""}`}>
            <Velvet candles={detailed} moving={moving} />
            <div className={`absolute inset-0${moving ? " ct-lid" : ""}`}>
              <Lid detailed={detailed} />
              <Rose large={!detailed} />
            </div>
          </div>
          {size !== "avatar" && <SkipButton onSkip={coffin.skip} />}
        </div>
      )}
      {size === "sheet" && (
        <span role="status" className="sr-only">
          {coffin.said}
        </span>
      )}
    </>
  );
}

const BRASS = ["oklch(0.86 0.1 85)", "oklch(0.68 0.11 75)", "oklch(0.5 0.09 65)"];

/** The lid's six corners, in the portrait's 100 x 100 box: all inside it. */
const LID: readonly (readonly [number, number])[] = [
  [41, 9],
  [59, 9],
  [73, 30],
  [62, 90],
  [38, 90],
  [27, 30],
];

/** The lid's outline scaled about its centre: the rim, panel and moulding. */
function outline(k: number): string {
  return LID.map(([x, y]) => `${(50 + (x - 50) * k).toFixed(2)},${(47 + (y - 47) * k).toFixed(2)}`).join(" ");
}

/** Opaque crimson velvet with faint folds, and candlelight at sheet size. */
function Velvet({ candles, moving }: { candles: boolean; moving: boolean }) {
  const id = useId();
  return (
    <svg
      data-velvet
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id={`${id}v`} cx="50%" cy="42%" r="70%">
          <stop offset="0" stopColor="oklch(0.32 0.12 18)" />
          <stop offset="0.75" stopColor="oklch(0.14 0.06 15)" />
          <stop offset="1" stopColor="oklch(0.09 0.04 15)" />
        </radialGradient>
        <pattern id={`${id}f`} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
          <rect width="5" height="14" fill="white" opacity="0.035" />
        </pattern>
        <radialGradient id={`${id}c`}>
          <stop offset="0" stopColor="oklch(0.85 0.15 75)" stopOpacity="0.45" />
          <stop offset="1" stopColor="oklch(0.85 0.15 75)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${id}v)`} />
      <rect width="100" height="100" fill={`url(#${id}f)`} />
      {candles && [15, 85].map((x) => <Candle key={x} x={x} glow={`url(#${id}c)`} moving={moving} />)}
    </svg>
  );
}

function Candle({ x, glow, moving }: { x: number; glow: string; moving: boolean }) {
  return (
    <g data-candle>
      <ellipse cx={x} cy="66" rx="9" ry="12" fill={glow} />
      <rect x={x - 1.6} y="70" width="3.2" height="12" rx="0.8" fill="oklch(0.88 0.03 85)" />
      <path
        className={moving ? "ct-flame" : undefined}
        d={`M${String(x)} 63c1.8 2.6 2 4.6 0 6.6c-2-2-1.8-4 0-6.6z`}
        fill="oklch(0.88 0.15 80)"
      />
    </g>
  );
}

/** Mahogany in a brass rim, with a moulding, studs at sheet size and a medallion. */
function Lid({ detailed }: { detailed: boolean }) {
  const id = useId();
  const brass = `url(#${id}b)`;
  return (
    <svg data-lid aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox="0 0 100 100">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          {BRASS.map((c, i) => (
            <stop key={c} offset={i / 2} stopColor={c} />
          ))}
        </linearGradient>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="oklch(0.42 0.08 35)" />
          <stop offset="0.55" stopColor="oklch(0.27 0.06 28)" />
          <stop offset="1" stopColor="oklch(0.18 0.04 24)" />
        </linearGradient>
        <pattern id={`${id}g`} width="2.6" height="100" patternUnits="userSpaceOnUse">
          <rect width="0.5" height="100" fill="black" opacity="0.16" />
        </pattern>
        <radialGradient id={`${id}s`} cx="35%" cy="25%" r="60%">
          <stop offset="0" stopColor="white" stopOpacity="0.16" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="51.5" cy="92" rx="17" ry="3.2" fill="black" opacity="0.55" />
      <polygon points={outline(1)} fill={brass} />
      <polygon points={outline(0.94)} fill={`url(#${id}w)`} />
      <polygon points={outline(0.94)} fill={`url(#${id}g)`} />
      <polygon points={outline(0.94)} fill={`url(#${id}s)`} />
      <polygon points={outline(0.74)} fill="none" stroke={brass} strokeWidth="0.7" opacity="0.75" />
      {detailed &&
        LID.map(([x, y]) => (
          <circle key={`${String(x)},${String(y)}`} cx={50 + (x - 50) * 0.86} cy={47 + (y - 47) * 0.86} r="1.25" fill={brass} />
        ))}
      <circle
        cx="50"
        cy="40"
        r={detailed ? 10 : 12}
        fill="oklch(0.2 0.06 20)"
        stroke={brass}
        strokeWidth={detailed ? 1.5 : 2}
      />
    </svg>
  );
}

/** Lucide Lab's rose, in the medallion: no icon set has a coffin (0084). */
function Rose({ large }: { large: boolean }) {
  return (
    <Icon
      data-rose
      iconNode={flowerRoseSingle}
      aria-hidden
      className={`absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2 ${
        large ? "h-[20%] w-[20%]" : "h-[17%] w-[17%]"
      }`}
      style={{ color: CRIMSON }}
      strokeWidth={large ? 2.2 : 1.9}
    />
  );
}
