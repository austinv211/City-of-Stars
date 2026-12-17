import { useEffect, useState } from "react";
import { useAddOnMechanics, useReducedMotion, type PortraitSize } from "@/addons/sdk";
import { HUNGER, meta } from "./meta";
import "./turn.css";

type State = "vampire" | "human" | null;
type Scene = "turned" | "cured";

/** Each scene's length (decision 0094), or a short fade with reduced motion. */
const sceneMs = (reduced: boolean) => (reduced ? 150 : 1600);

/** The cure's light motes on the sheet: where each rises, and when. */
const MOTES = [
  ["30%", "300ms"],
  ["50%", "500ms"],
  ["70%", "700ms"],
] as const;

const SAID: Record<Scene, string> = { turned: "Turned into a vampire", cured: "Cured" };

/**
 * Plays a scene when the character changes between human and vampire on
 * screen (decision 0094). `null` is "not known": the mechanics loading, or
 * the add-on off. A change from or to it plays nothing, so neither a page
 * opening on a vampire nor the add-on being switched off counts.
 */
function useTurn(state: State, reduced: boolean) {
  const [seen, setSeen] = useState(state);
  const [scene, setScene] = useState<Scene | null>(null);
  const [run, setRun] = useState(0);
  const [said, setSaid] = useState("");
  if (seen !== state) {
    setSeen(state);
    if (seen && state) {
      const next = state === "vampire" ? "turned" : "cured";
      setScene(next);
      setRun(run + 1);
      setSaid(SAID[next]);
    }
  }
  useEffect(() => {
    if (!scene) return;
    const end = setTimeout(() => {
      setScene(null);
    }, sceneMs(reduced));
    return () => {
      clearTimeout(end);
    };
  }, [scene, run, reduced]);
  return { scene, run, said };
}

/**
 * The turned and cured scenes over a portrait, and the crimson cast a
 * vampire's portrait keeps (plan turned-cured-scenes, R1–R5).
 */
export function TurnScene({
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
  const mech = useAddOnMechanics(campaignId, meta.id);
  const state: State =
    mech.loading || !mech.meter(HUNGER)
      ? null
      : mech.appliesTo(HUNGER, characterId)
        ? "vampire"
        : "human";
  const reduced = useReducedMotion();
  const { scene, run, said } = useTurn(state, reduced);
  const shape = round ? "rounded-full" : "";
  const sheet = size === "sheet";
  const motion = reduced ? "ct-turn-quick" : "";

  return (
    <>
      {state === "vampire" && (
        <span
          aria-hidden="true"
          data-vampire-cast
          className={`ct-cast pointer-events-none absolute inset-0 ${shape} ${scene === "turned" ? `ct-cast-in ${motion}` : ""}`}
        />
      )}
      {scene && (
        <div
          key={run}
          data-scene={scene}
          className={`ct-turn ct-${scene} ${motion} pointer-events-none absolute inset-0 overflow-hidden ${shape}`}
        >
          {scene === "turned" ? (
            <Turned reduced={reduced} />
          ) : (
            <Cured reduced={reduced} sheet={sheet} />
          )}
          {sheet && (
            <span className="ct-caption" aria-hidden="true">
              {scene === "turned" ? "Turned" : "Cured"}
            </span>
          )}
        </div>
      )}
      {sheet && (
        <span role="status" className="sr-only">
          {said}
        </span>
      )}
    </>
  );
}

/** Colour drains to grey, crimson floods in, a glow rises from the edges. */
function Turned({ reduced }: { reduced: boolean }) {
  if (reduced) return null;
  return (
    <>
      <span className="ct-drain absolute inset-0" />
      <span className="ct-flood absolute inset-0" />
      <span className="ct-glow absolute inset-0" />
    </>
  );
}

/** Dawn sweeps down and the crimson lifts behind it, light motes rising. */
function Cured({ reduced, sheet }: { reduced: boolean; sheet: boolean }) {
  return (
    <>
      <span className="ct-lift absolute inset-0" />
      {!reduced && <span className="ct-dawn absolute inset-0" />}
      {!reduced && <span className="ct-glow ct-warm absolute inset-0" />}
      {!reduced &&
        sheet &&
        MOTES.map(([left, delay]) => (
          <span
            key={left}
            className="ct-mote"
            style={{ left, animationDelay: delay }}
          />
        ))}
    </>
  );
}
