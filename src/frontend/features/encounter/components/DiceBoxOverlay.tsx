import { useEffect } from "react";
import "@3d-dice/dice-box/dist/style.css";
import { useDice } from "../context/DiceContext";
import { cn } from "@/lib/utils";
import type { DiceRollBroadcast } from "../types/encounter.types";

const DISMISS_MS = 2500;

function parseSides(diceType: string): number {
  const m = /d(\d+)/i.exec(diceType);
  return m ? parseInt(m[1]) : 20;
}

const DICE_COLOR: Record<string, string> = {
  d4: "#f59e0b",
  d6: "#3b82f6",
  d8: "#22c55e",
  d10: "#a855f7",
  d12: "#f43f5e",
  d20: "#6366f1",
  d100: "#64748b",
};

// ── Result card ────────────────────────────────────────────────────────────

const sign = (n: number) => (n >= 0 ? `+${String(n)}` : String(n));

/** The d20's natural 20 or 1, if this roll was one. */
function critOf({ diceType, result }: DiceRollBroadcast) {
  if (parseSides(diceType) !== 20) return null;
  if (result === 20) return "crit";
  if (result === 1) return "fumble";
  return null;
}

function Verdict({ crit }: { crit: "crit" | "fumble" | null }) {
  if (crit === "crit") {
    return (
      <p className="text-xs font-bold text-yellow-500 uppercase tracking-widest">Critical Hit!</p>
    );
  }
  if (crit === "fumble") {
    return (
      <p className="text-xs font-bold text-red-500 uppercase tracking-widest">Critical Fail</p>
    );
  }
  return null;
}

/** Each die's face, with the one advantage or disadvantage dropped. */
function DieChips({ rolls, discarded }: { rolls: number[]; discarded?: number }) {
  if (rolls.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1 justify-center">
      {rolls.map((v, i) => (
        <span key={i} className="text-xs font-bold bg-muted rounded px-2 py-0.5 tabular-nums">
          {v}
        </span>
      ))}
      {discarded !== undefined && (
        <span className="text-xs font-bold bg-muted/40 rounded px-2 py-0.5 tabular-nums line-through text-muted-foreground">
          {discarded}
        </span>
      )}
    </div>
  );
}

/** The sum, e.g. "4 + 6 + 3 +2 = 15"; or just the total, large, if there's nothing to add. */
function Sum({ current, crit }: { current: DiceRollBroadcast; crit: "crit" | "fumble" | null }) {
  const { rolls = [], result, modifier, total } = current;
  if (rolls.length <= 1 && modifier === 0) {
    return (
      <p
        className={cn(
          "text-4xl font-black",
          crit === "crit" && "text-yellow-500",
          crit === "fumble" && "text-red-500",
          crit === null && "text-foreground",
        )}
      >
        {total}
      </p>
    );
  }
  return (
    <p className="text-xs text-muted-foreground tabular-nums">
      {rolls.length > 1 ? rolls.join(" + ") : result}
      {modifier !== 0 && <span> {sign(modifier)}</span>}
      <span className="text-foreground font-semibold"> = {total}</span>
    </p>
  );
}

function ResultCard({ current }: { current: DiceRollBroadcast }) {
  const { diceType, total, rollType, characterName, advantage, disadvantage } = current;
  const firstDie = diceType.split("+")[0]?.trim() ?? "d20";
  const accentColor = DICE_COLOR[firstDie] ?? DICE_COLOR.d20;
  const crit = critOf(current);

  return (
    <div className="bg-card/95 backdrop-blur-md border shadow-2xl rounded-2xl p-6 flex flex-col items-center gap-3 min-w-[220px] max-w-[320px]">
      <div
        className={cn(
          "h-24 w-24 rounded-2xl flex items-center justify-center shadow-inner",
          crit === "crit" && "ring-4 ring-yellow-400",
          crit === "fumble" && "ring-4 ring-red-500",
        )}
        style={{
          background: `linear-gradient(135deg, ${accentColor}cc, ${accentColor}77)`,
        }}
      >
        <span className="text-5xl font-black tabular-nums select-none text-white drop-shadow-md">
          {total}
        </span>
      </div>
      <span className="text-xs font-bold bg-card border px-2 py-0.5 rounded-full text-foreground -mt-5">
        {diceType}
      </span>

      <div className="text-center space-y-0.5">
        <p className="text-sm font-semibold">{characterName}</p>
        <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
          {rollType}
          {advantage && (
            <span className="text-green-500 font-bold text-[10px] uppercase">ADV</span>
          )}
          {disadvantage && (
            <span className="text-red-400 font-bold text-[10px] uppercase">DIS</span>
          )}
        </p>
      </div>

      <div className="w-full border-t pt-3 text-center space-y-2">
        <Verdict crit={crit} />
        <DieChips rolls={current.rolls ?? []} discarded={current.discardedRoll} />
        <Sum current={current} crit={crit} />
      </div>
    </div>
  );
}

// ── Overlay ────────────────────────────────────────────────────────────────

export function DiceBoxOverlay() {
  const { animQueue, shiftAnim, diceAnimating, clearDiceAnimation } = useDice();
  const current = animQueue.at(0) ?? null;

  // Auto-dismiss after DISMISS_MS once a roll result appears in the queue.
  useEffect(() => {
    if (!current) return;
    const t = setTimeout(() => {
      clearDiceAnimation();
      shiftAnim();
    }, DISMISS_MS);
    return () => clearTimeout(t);
  }, [current, shiftAnim, clearDiceAnimation]);

  // Layer order, above dialogs (z-50) so a roll made from one, like the
  // roll request pop-up (decision 0091), plays in front of it:
  //   60 — dark backdrop
  //   61 — dice canvas (DiceBox appends its canvas here)
  //   62 — result card anchored center; it takes no clicks, so it never
  //        counts as a click outside the dialog
  //
  // #dice-box-container must stay at a stable tree position — a root-type
  // change (div ↔ Fragment) unmounts it and detaches Babylon.js's canvas.
  return (
    <>
      {diceAnimating && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            zIndex: 60,
            background: "rgba(0,0,0,0.55)",
            backdropFilter: "blur(2px)",
          }}
        />
      )}
      <div
        id="dice-box-container"
        className="fixed inset-0 pointer-events-none"
        style={{ zIndex: 61, opacity: diceAnimating ? 1 : 0 }}
      />
      {current && (
        <div
          className="fixed inset-0 flex items-center justify-center pointer-events-none"
          style={{ zIndex: 62 }}
        >
          <ResultCard current={current} />
        </div>
      )}
    </>
  );
}
