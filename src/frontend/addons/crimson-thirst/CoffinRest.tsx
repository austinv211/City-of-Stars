import { useEffect, useState, type CSSProperties } from "react";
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
 * The coffin rest over a vampire's portrait (R10, decision 0084): night
 * falls, a lid with a crimson rose slides down, rests and lifts. With
 * reduced motion only the rose fades in and out.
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
  return (
    <>
      {coffin.playing && (
        <div
          key={coffin.run}
          data-rest="coffin"
          className={`pointer-events-none absolute inset-0 overflow-hidden${round ? " rounded-full" : ""}`}
          style={style}
        >
          {/* With reduced motion the app stills every animation at its last
              frame, which would hide the night and rose: draw them still. */}
          <div
            className={`absolute inset-0${reduced ? "" : " ct-night"}`}
            style={{ background: "oklch(0.12 0.04 270 / 0.75)" }}
          />
          {reduced ? <Rose /> : <Lid />}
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

function Lid() {
  return (
    <div
      data-lid
      className="ct-lid absolute inset-x-[14%] -inset-y-[4%] flex items-center justify-center"
      style={{
        background: "linear-gradient(180deg, oklch(0.3 0.06 30), oklch(0.18 0.04 25))",
      }}
    >
      <Rose />
    </div>
  );
}

/** Lucide Lab's rose: no icon set has a coffin (decision 0084). */
function Rose() {
  return (
    <div data-rose className="absolute inset-0 flex items-center justify-center">
      <Icon
        iconNode={flowerRoseSingle}
        aria-hidden
        className="h-[30%] w-[30%]"
        style={{ color: CRIMSON }}
        strokeWidth={2}
      />
    </div>
  );
}
