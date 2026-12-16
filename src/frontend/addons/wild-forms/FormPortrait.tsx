import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import {
  HYBRID_PREFIX,
  useCharacterAddOnData,
  useFormNames,
  useReducedMotion,
  type SlotProps,
} from "@/addons/sdk";
import {
  CARD_GOLD_LEAVES,
  CARD_LEAVES,
  SHEET_GOLD_LEAVES,
  SHEET_LEAVES,
  type Leaf,
} from "./leaves";
import { meta, NO_ART, type FormArtData } from "./meta";
import { GOLD } from "./presets";
import { crestFrame, crestOf } from "./crest";
import { useGroupOf } from "./useCampaignForms";
import { CrestSparks, HybridMark } from "./UltimateMarks";
import { RestLayer } from "./RestScene";
import { SkipButton } from "./SkipButton";
import { useRestScene } from "./useRestScene";
import "./scene.css";

/** "a Wolf", "an Elk". */
const withArticle = (name: string) => `${/^[aeiou]/i.test(name) ? "an" : "a"} ${name}`;

/** A change of form being played: from one form (or none) to another. */
interface Scene {
  run: number;
  from: string | null;
  to: string | null;
  /** Into an ultimate form: the gold scene (decision 0059). */
  gold: boolean;
  /** Out of an ultimate form: the fading face keeps its crest. */
  fromGold: boolean;
}

/** Joins classes, skipping the ones switched off. */
const cx = (...parts: (string | false)[]) => parts.filter(Boolean).join(" ");

const isHybrid = (key: string | null) => key?.startsWith(HYBRID_PREFIX) ?? false;

/** The scene's length: 1.1 s, 1.4 s in gold, a short fade with reduced motion. */
const sceneMs = (scene: Scene, reduced: boolean) =>
  reduced ? 150 : scene.gold ? 1400 : 1100;

/**
 * Plays the leaf burst when the form changes (decision 0056). A new form
 * since the last render starts the scene in the same render (React's "adjust
 * state on a prop change" pattern), so the first frame already shows it.
 */
function useFormScene(formKey: string | null, gold: boolean, reduced: boolean) {
  const [seen, setSeen] = useState(formKey);
  const nameOf = useFormNames([formKey, seen]);
  const [seenGold, setSeenGold] = useState(gold);
  const [scene, setScene] = useState<Scene | null>(null);
  const [said, setSaid] = useState("");

  if (seen !== formKey) {
    setSeen(formKey);
    setSeenGold(gold);
    setScene({
      run: (scene?.run ?? 0) + 1,
      from: seen,
      to: formKey,
      gold,
      fromGold: seenGold,
    });
    setSaid(formKey ? `Now ${withArticle(nameOf(formKey))}` : "Back to normal");
  }

  useEffect(() => {
    if (!scene) return;
    const end = setTimeout(
      () => {
        setScene(null);
      },
      sceneMs(scene, reduced),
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
 * the scene. An ultimate form wears a gold crest; a hybrid keeps the
 * portrait and adds the creature's sigil (R6, decision 0059). When the
 * character rests, their rest scene plays here (R8, decision 0065), unless
 * a change of form is playing.
 */
export function FormPortrait({
  campaignId,
  characterId,
  size,
  round,
  transformation,
  children,
}: SlotProps["portrait"]) {
  const formKey = transformation?.form ?? null;
  const ultimate = transformation?.kind === "ultimate";
  const reduced = useReducedMotion();
  const { scene, said, skip, nameOf } = useFormScene(formKey, ultimate, reduced);
  const { shownKey, covered, crest } = shown(formKey, ultimate, scene);
  const rest = useRestScene(campaignId, characterId, reduced);

  return (
    <div
      className="relative inline-block shrink-0 align-top"
      data-form={formKey ?? undefined}
    >
      <div className={covered ? "invisible" : undefined}>{children}</div>
      {shownKey && (
        <FormMarks
          characterId={characterId}
          formKey={shownKey}
          name={nameOf(shownKey)}
          round={round}
          crest={crest}
          settling={Boolean(scene && formKey)}
        />
      )}
      {scene && (
        <SceneLayer
          key={scene.run}
          toForm={formKey !== null && !isHybrid(formKey)}
          gold={scene.gold}
          round={round}
          reduced={reduced}
          leaves={leavesFor(size, scene.gold)}
          onSkip={size === "avatar" ? null : skip}
        >
          {children}
        </SceneLayer>
      )}
      {!scene && rest.playing && (
        <RestLayer
          key={rest.playing.run}
          playing={rest.playing}
          size={size}
          round={round}
          reduced={reduced}
          onSkip={size === "avatar" ? null : rest.skip}
        />
      )}
      {size === "sheet" && (
        <>
          <span role="status" className="sr-only">
            {said}
          </span>
          <span aria-live="polite" className="sr-only">
            {rest.said}
          </span>
        </>
      )}
    </div>
  );
}

/**
 * What the portrait shows: the form, or while returning to normal the old
 * form under the fading portrait. A hybrid has no face of its own: the
 * portrait stays, marked, so nothing covers it.
 */
function shown(formKey: string | null, ultimate: boolean, scene: Scene | null) {
  const shownKey = formKey ?? scene?.from ?? null;
  return {
    shownKey,
    covered: shownKey !== null && !isHybrid(shownKey),
    crest: formKey ? ultimate : (scene?.fromGold ?? false),
  };
}

function leavesFor(size: SlotProps["portrait"]["size"], gold: boolean): Leaf[] {
  if (size === "sheet") return gold ? SHEET_GOLD_LEAVES : SHEET_LEAVES;
  return gold ? CARD_GOLD_LEAVES : CARD_LEAVES;
}

/** A form's face over the portrait, or a hybrid's marks on it. */
function FormMarks(p: {
  characterId: string;
  formKey: string;
  name: string;
  round: boolean;
  crest: boolean;
  settling: boolean;
}) {
  if (isHybrid(p.formKey)) {
    return (
      <HybridMark
        creature={p.formKey.slice(HYBRID_PREFIX.length)}
        name={p.name}
        round={p.round}
      />
    );
  }
  return <FormFace {...p} />;
}

/**
 * The portrait fading over the form, with the leaves above both. A hybrid's
 * portrait stays, so it doesn't fade. In gold, a ring flares once.
 */
function SceneLayer({
  toForm,
  gold,
  round,
  reduced,
  leaves,
  onSkip,
  children,
}: {
  toForm: boolean;
  gold: boolean;
  round: boolean;
  reduced: boolean;
  leaves: Leaf[];
  /** An avatar sits inside other buttons (the filmstrip), so it gets no Skip. */
  onSkip: (() => void) | null;
  children: ReactNode;
}) {
  const fade = `${toForm ? "wf-hide" : "wf-show"}${reduced ? " wf-quick" : ""}`;
  return (
    <div
      data-scene={gold ? "ultimate" : "wild-shape"}
      className={cx("pointer-events-none absolute inset-0", gold && "wf-gold")}
    >
      <div className={`absolute inset-0 ${fade}`}>{children}</div>
      {gold && !reduced && (
        <span
          data-flare
          aria-hidden="true"
          className={cx("wf-flare absolute inset-0 border-2", round && "rounded-full")}
          style={{ borderColor: GOLD }}
        />
      )}
      {!reduced && <Leaves leaves={leaves} />}
      {onSkip && <SkipButton onSkip={onSkip} />}
    </div>
  );
}

function FormFace({
  characterId,
  formKey,
  name,
  round,
  crest,
  settling,
}: {
  characterId: string;
  formKey: string;
  name: string;
  round: boolean;
  /** An ultimate form: the gold crest around its emblem (decision 0059). */
  crest: boolean;
  settling: boolean;
}) {
  const { data } = useCharacterAddOnData<FormArtData>(meta, characterId, NO_ART);
  const group = useGroupOf()(formKey);
  const emblem = crest ? crestOf(formKey, group) : null;
  const Icon = emblem?.Icon ?? group.Icon;
  const url = data.art[formKey];
  const hue = String(group.hue);
  const frame: CSSProperties = emblem
    ? crestFrame
    : { borderColor: `oklch(0.55 0.1 ${hue})`, background: `oklch(0.22 0.04 ${hue})` };
  const box = `absolute inset-0 h-full w-full border-2${round ? " rounded-full" : ""}${settling ? " wf-settle" : ""}`;
  const face = url ? (
    <img
      src={url}
      alt={name}
      data-crest={emblem?.id}
      className={`${box} object-cover`}
      style={frame}
    />
  ) : (
    <span
      role="img"
      aria-label={name}
      data-group={group.name}
      data-crest={emblem?.id}
      className={`${box} flex items-center justify-center`}
      style={frame}
    >
      <Icon
        aria-hidden
        className="h-3/5 w-3/5"
        style={{ color: emblem ? GOLD : `oklch(0.82 0.11 ${hue})` }}
      />
    </span>
  );
  return (
    <>
      {face}
      {emblem && <CrestSparks />}
    </>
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
