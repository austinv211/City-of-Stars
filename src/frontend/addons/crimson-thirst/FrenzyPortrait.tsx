import { useEffect, useState } from "react";
import {
  Burst,
  burstSet,
  useAddOnMechanics,
  useCharacterAddOnData,
  useReducedMotion,
  type PortraitSize,
  type SlotProps,
} from "@/addons/sdk";
import { CoffinRest } from "./CoffinRest";
import { TurnScene } from "./TurnScene";
import { CRIMSON, FRENZY, meta, NO_ART, type FrenzyArtData } from "./meta";
import "./frenzy.css";

/** Lucide's droplet, the drop Hunger is drawn with. */
const DROP =
  "M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z";
const BLOODS = [CRIMSON, "oklch(0.5 0.19 25)", "oklch(0.7 0.16 28)"];
const options = { colours: BLOODS, aspect: 1 };
const SHEET_DROPS = burstSet(18, 0.8, options);
const CARD_DROPS = burstSet(7, 0.4, options);

/** The scene's length (decision 0080): Wild Forms' 1.1 s, or a short fade. */
const sceneMs = (reduced: boolean) => (reduced ? 150 : 1100);

/** The dark crimson behind a frenzy picture, as in its sheet thumbnail. */
const ART_BACKING = "oklch(0.22 0.07 25)";

const cx = (...parts: (string | false)[]) => parts.filter(Boolean).join(" ");

/**
 * Plays the scene when frenzy starts on screen, not when a page opens on a
 * frenzied character (React's "adjust state on a prop change" pattern, so
 * the first frame already shows it).
 */
function useFrenzyScene(frenzied: boolean, reduced: boolean) {
  const [seen, setSeen] = useState(frenzied);
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [said, setSaid] = useState("");
  if (seen !== frenzied) {
    setSeen(frenzied);
    setPlaying(frenzied);
    if (frenzied) setRun(run + 1);
    setSaid(frenzied ? "Frenzied" : "The frenzy ends");
  }
  useEffect(() => {
    if (!playing) return;
    const end = setTimeout(() => {
      setPlaying(false);
    }, sceneMs(reduced));
    return () => {
      clearTimeout(end);
    };
  }, [playing, run, reduced]);
  return { playing, run, said };
}

/**
 * A frenzied vampire's portrait (R9, decisions 0076, 0080): their frenzy
 * portrait or their own in crimson, ringed by a pulsing crimson ring, with
 * the droplet burst on every screen as the frenzy starts.
 */
export function FrenzyPortrait({
  campaignId,
  characterId,
  size,
  round,
  children,
}: SlotProps["portrait"]) {
  const mech = useAddOnMechanics(campaignId, meta.id);
  const frenzied =
    mech.appliesTo(FRENZY, characterId) && mech.value(FRENZY, characterId) > 0;
  const reduced = useReducedMotion();
  const scene = useFrenzyScene(frenzied, reduced);

  return (
    <div
      className="relative inline-block shrink-0 align-top"
      data-frenzied={frenzied || undefined}
    >
      {children}
      <TurnScene
        campaignId={campaignId}
        characterId={characterId}
        size={size}
        round={round}
      />
      {frenzied && (
        <FrenzyFace
          key={scene.run}
          characterId={characterId}
          round={round}
          entering={scene.playing}
          reduced={reduced}
        />
      )}
      {scene.playing && (
        <div data-scene="frenzy" className="pointer-events-none absolute inset-0">
          {!reduced && <Drops size={size} />}
        </div>
      )}
      <CoffinRest
        campaignId={campaignId}
        characterId={characterId}
        size={size}
        round={round}
      />
      {size === "sheet" && (
        <span role="status" className="sr-only">
          {scene.said}
        </span>
      )}
    </div>
  );
}

function Drops({ size }: { size: PortraitSize }) {
  return (
    <Burst
      particles={size === "sheet" ? SHEET_DROPS : CARD_DROPS}
      viewBox="0 0 24 24"
      shape={(p) => <path d={DROP} fill={p.colour} />}
    />
  );
}

/**
 * The frenzied face over the portrait, and the ring round it. Only a
 * frenzied portrait reads the frenzy art, so calm ones cost nothing.
 */
function FrenzyFace({
  characterId,
  round,
  entering,
  reduced,
}: {
  characterId: string;
  round: boolean;
  entering: boolean;
  reduced: boolean;
}) {
  const { data } = useCharacterAddOnData<FrenzyArtData>(meta, characterId, NO_ART);
  const art = data.art;
  const shape = round ? "rounded-full" : "";
  // Each layer fades on its own: fading a wrapper would cut the tint's blend
  // off from the portrait under it, and show a flat disc mid-scene.
  const enter = entering && cx("ct-enter", reduced && "ct-quick");
  return (
    <div className="pointer-events-none absolute inset-0">
      {art ? (
        <img
          src={art}
          alt="Frenzied"
          className={cx("absolute inset-0 h-full w-full object-cover", shape, enter)}
          // Opaque, as Wild Forms' form art is, so a picture with
          // transparency hides the portrait under it (decision 0095).
          style={{ background: ART_BACKING }}
        />
      ) : (
        <span
          aria-hidden="true"
          className={cx("absolute inset-0 mix-blend-color", shape, enter)}
          style={{ background: CRIMSON }}
        />
      )}
      <span
        aria-hidden="true"
        className={cx("ct-pulse absolute inset-0 border-2", shape, enter)}
        style={{ borderColor: CRIMSON }}
      />
    </div>
  );
}
