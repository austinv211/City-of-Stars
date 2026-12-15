import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import {
  useCharacterAddOnData,
  useFormNames,
  useReducedMotion,
  type SlotProps,
} from "@/addons/sdk";
import { groupOf } from "./groups";
import { CARD_LEAVES, SHEET_LEAVES, type Leaf } from "./leaves";
import { meta, NO_ART, type FormArtData } from "./meta";
import "./scene.css";

/** "a Wolf", "an Elk". */
const withArticle = (name: string) => `${/^[aeiou]/i.test(name) ? "an" : "a"} ${name}`;

/** A change of form being played: from one form (or none) to another. */
interface Scene {
  run: number;
  from: string | null;
  to: string | null;
}

/**
 * Plays the leaf burst when the form changes (decision 0056). A new form
 * since the last render starts the scene in the same render (React's "adjust
 * state on a prop change" pattern), so the first frame already shows it.
 */
function useFormScene(formKey: string | null, reduced: boolean) {
  const nameOf = useFormNames();
  const [seen, setSeen] = useState(formKey);
  const [scene, setScene] = useState<Scene | null>(null);
  const [said, setSaid] = useState("");

  if (seen !== formKey) {
    setSeen(formKey);
    setScene({ run: (scene?.run ?? 0) + 1, from: seen, to: formKey });
    setSaid(formKey ? `Now ${withArticle(nameOf(formKey))}` : "Back to normal");
  }

  useEffect(() => {
    if (!scene) return;
    const end = setTimeout(
      () => {
        setScene(null);
      },
      reduced ? 150 : 1100,
    );
    return () => {
      clearTimeout(end);
    };
  }, [scene, reduced]);

  const skip = () => {
    setScene(null);
  };
  return { scene, said, skip, nameOf };
}

/**
 * A character's portrait while in a form (R3), with the leaf burst when the
 * form changes on screen (R2). A page that opens in a form shows it without
 * the scene.
 */
export function FormPortrait({
  characterId,
  size,
  round,
  transformation,
  children,
}: SlotProps["portrait"]) {
  const formKey = transformation?.form ?? null;
  const reduced = useReducedMotion();
  const { scene, said, skip, nameOf } = useFormScene(formKey, reduced);
  // Returning to normal, the face shown under the fading portrait is the old form.
  const faceKey = formKey ?? scene?.from ?? null;

  return (
    <div
      className="relative inline-block shrink-0 align-top"
      data-form={formKey ?? undefined}
    >
      <div className={faceKey ? "invisible" : undefined}>{children}</div>
      {faceKey && (
        <FormFace
          characterId={characterId}
          formKey={faceKey}
          name={nameOf(faceKey)}
          round={round}
          settling={Boolean(scene && formKey)}
        />
      )}
      {scene && (
        <SceneLayer
          key={scene.run}
          toForm={formKey !== null}
          reduced={reduced}
          leaves={size === "sheet" ? SHEET_LEAVES : CARD_LEAVES}
        >
          {children}
        </SceneLayer>
      )}
      {/* An avatar sits inside other buttons (the filmstrip), so it gets no Skip. */}
      {scene && size !== "avatar" && <SkipButton onSkip={skip} />}
      {size === "sheet" && (
        <span role="status" className="sr-only">
          {said}
        </span>
      )}
    </div>
  );
}

/** The portrait fading over the form, with the leaves above both. */
function SceneLayer({
  toForm,
  reduced,
  leaves,
  children,
}: {
  toForm: boolean;
  reduced: boolean;
  leaves: Leaf[];
  children: ReactNode;
}) {
  const fade = `${toForm ? "wf-hide" : "wf-show"}${reduced ? " wf-quick" : ""}`;
  return (
    <div data-scene className="pointer-events-none absolute inset-0">
      <div className={`absolute inset-0 ${fade}`}>{children}</div>
      {!reduced && <Leaves leaves={leaves} />}
    </div>
  );
}

/** The whole portrait is the Skip target, so it's big enough to tap. */
function SkipButton({ onSkip }: { onSkip: () => void }) {
  return (
    <button
      type="button"
      aria-label="Skip"
      className="absolute inset-0 cursor-pointer bg-transparent"
      onClick={onSkip}
    />
  );
}

function FormFace({
  characterId,
  formKey,
  name,
  round,
  settling,
}: {
  characterId: string;
  formKey: string;
  name: string;
  round: boolean;
  settling: boolean;
}) {
  const { data } = useCharacterAddOnData<FormArtData>(meta, characterId, NO_ART);
  const group = groupOf(formKey);
  const url = data.art[formKey];
  const frame: CSSProperties = {
    borderColor: `oklch(0.55 0.1 ${String(group.hue)})`,
    background: `oklch(0.22 0.04 ${String(group.hue)})`,
  };
  const box = `absolute inset-0 h-full w-full border-2${round ? " rounded-full" : ""}${settling ? " wf-settle" : ""}`;
  if (url) {
    return <img src={url} alt={name} className={`${box} object-cover`} style={frame} />;
  }
  return (
    <span
      role="img"
      aria-label={name}
      data-group={group.name}
      className={`${box} flex items-center justify-center`}
      style={frame}
    >
      <group.Icon
        aria-hidden
        className="h-3/5 w-3/5"
        style={{ color: `oklch(0.82 0.11 ${String(group.hue)})` }}
      />
    </span>
  );
}

function Leaves({ leaves }: { leaves: Leaf[] }) {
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
