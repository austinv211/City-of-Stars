import type { CSSProperties } from "react";
import { MoonStar, Music } from "lucide-react";
import { SkipButton, type PortraitSize } from "@/addons/sdk";
import { restBits, restMs, type RestScene } from "./restScenes";
import type { Playing } from "./useRestScene";

const STAR = "M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z";
const LEAF = "M2 12C6 3 18 3 22 12 18 21 6 21 2 12z";

/**
 * The scene over the portrait (decisions 0065, 0089): a painted, opaque
 * backdrop covers it, the scene's emblem rises with its particles, then it
 * clears. A long rest is at night, with stars and a moon. Reduced motion
 * shows the scene still, briefly: the global reduced-motion rule cuts
 * animations to their last frame, which is invisible, so the fades are left
 * off.
 */
export function RestLayer({
  playing,
  size,
  round,
  reduced,
  onSkip,
}: {
  playing: Playing;
  size: PortraitSize;
  round: boolean;
  reduced: boolean;
  onSkip: (() => void) | null;
}) {
  const { scene, kind } = playing;
  const ms = restMs(kind, reduced);
  const night = kind === "long";
  const hue = String(scene.hue);
  const lively = !reduced && size !== "avatar";
  const style = {
    "--wf-rest": `${String(ms)}ms`,
    "--wf-lift": size === "sheet" ? "-46px" : "-24px",
  } as CSSProperties;
  const ink = `oklch(0.88 0.1 ${hue})`;
  const shape = round ? " rounded-full" : "";
  const veil = reduced ? "" : "wf-rest-veil ";
  const emblem = reduced ? "" : "wf-rest-emblem ";
  return (
    <div
      data-rest={scene.id}
      data-rest-kind={kind}
      className={`pointer-events-none absolute inset-0 overflow-hidden${shape}`}
      style={style}
    >
      <Backdrop className={veil} hue={hue} night={night} stars={night && size !== "avatar"} />
      {lively && scene.motion === "breathe" && <Rings ms={ms} color={ink} />}
      <div className={`${emblem}absolute inset-0 flex items-center justify-center`}>
        <scene.Icon
          aria-hidden
          className="h-[46%] w-[46%]"
          style={{ color: ink, filter: `drop-shadow(0 0 6px oklch(0.7 0.15 ${hue} / 0.7))` }}
          strokeWidth={1.6}
        />
      </div>
      {night && size !== "avatar" && (
        <MoonStar
          aria-hidden
          data-moon
          className={`${emblem}absolute h-[17%] w-[17%] ${
            // Inside the circle's curve on a round portrait.
            round ? "right-[18%] top-[14%]" : "right-[7%] top-[7%]"
          }`}
          style={{ color: "oklch(0.9 0.06 95)" }}
        />
      )}
      {lively && <Bits scene={scene} ms={ms} scale={size === "sheet" ? 1 : 0.6} />}
      {onSkip && <SkipButton onSkip={onSkip} />}
    </div>
  );
}

/** Where the stars sit on a night sky: fixed, so every rest looks the same. */
const STARS = Array.from({ length: 14 }, (_, i) => ({
  left: `${String(((i * 41) % 92) + 4)}%`,
  top: `${String(((i * 29) % 44) + 4)}%`,
  opacity: 0.4 + (i % 3) * 0.2,
}));

/**
 * The painted scene behind the emblem (decision 0089): an opaque sky, night
 * indigo or a dusk in the scene's hue, a ground glow and a halo in its hue,
 * and a vignette. Nothing in it lets the portrait through.
 */
function Backdrop({
  className,
  hue,
  night,
  stars,
}: {
  className: string;
  hue: string;
  night: boolean;
  stars: boolean;
}) {
  const sky = night
    ? "linear-gradient(180deg, oklch(0.2 0.07 268), oklch(0.13 0.05 262) 70%)"
    : `linear-gradient(180deg, oklch(0.34 0.09 ${hue}), oklch(0.18 0.06 ${hue}) 75%)`;
  return (
    <div aria-hidden="true" className={`${className}absolute inset-0`}>
      <div data-rest-sky className="absolute inset-0" style={{ background: sky }} />
      {stars &&
        STARS.map((star, i) => (
          <span key={i} className="absolute h-0.5 w-0.5 rounded-full bg-white" style={star} />
        ))}
      <div
        className="absolute -inset-x-[10%] -bottom-[38%] h-[62%] rounded-full"
        style={{
          background: `radial-gradient(closest-side, oklch(0.5 0.14 ${hue} / 0.55), oklch(0.14 0.04 ${hue}) 70%)`,
        }}
      />
      <div
        className="absolute inset-[11%] rounded-full"
        style={{
          background: `radial-gradient(closest-side, oklch(0.62 0.15 ${hue} / 0.45), transparent)`,
        }}
      />
      <div
        className="absolute inset-0"
        style={{ boxShadow: "inset 0 0 28px 10px oklch(0.08 0.03 260 / 0.8)" }}
      />
    </div>
  );
}

function Rings({ ms, color }: { ms: number; color: string }) {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          aria-hidden="true"
          data-ring
          className="wf-rest-ring absolute inset-[15%] rounded-full border-2"
          style={
            {
              borderColor: color,
              "--wf-delay": `${String(Math.round(ms * (0.12 + i * 0.18)))}ms`,
            } as CSSProperties
          }
        />
      ))}
    </>
  );
}

function Bits({ scene, ms, scale }: { scene: RestScene; ms: number; scale: number }) {
  const hue = String(scene.hue);
  return (
    <div aria-hidden="true">
      {restBits(scene, ms).map((bit, i) => {
        const px = Math.round(bit.size * scale);
        const style = {
          left: `${String(bit.x)}%`,
          top: `${String(bit.y)}%`,
          width: px,
          height: px,
          "--wf-delay": `${String(bit.delay)}ms`,
        } as CSSProperties;
        if (scene.motion === "notes") {
          return (
            <Music
              key={i}
              data-bit
              className="wf-rest-bit"
              style={{ ...style, color: `oklch(0.88 0.1 ${hue})` }}
            />
          );
        }
        return (
          <svg key={i} data-bit data-motion={scene.motion} className="wf-rest-bit" style={style} viewBox="0 0 24 24">
            {scene.motion === "rise" ? (
              <circle cx="12" cy="12" r="6" fill={`oklch(0.85 0.13 ${hue})`} />
            ) : (
              <path d={scene.motion === "twinkle" ? STAR : LEAF} fill={`oklch(0.85 0.13 ${hue})`} />
            )}
          </svg>
        );
      })}
    </div>
  );
}
