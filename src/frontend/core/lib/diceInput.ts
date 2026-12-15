export type DiceCheck =
  { ok: true; min: number; max: number; label: string } | { ok: false; label: string };

const EXAMPLE = "Type a number or dice, like 2, 1d6 or 1d4+1";
const DICE = /^(\d*)d(\d+)([+-]\d+)?$/;

/**
 * Checks an amount typed into a trigger (R5): a whole number or dice
 * notation, the same forms the database's mechanics_roll accepts.
 */
export function checkDice(text: string): DiceCheck {
  const t = text.trim();
  if (/^\d+$/.test(t)) {
    const n = Number(t);
    return { ok: true, min: n, max: n, label: `Always ${String(n)}` };
  }
  const m = DICE.exec(t);
  if (!m) return { ok: false, label: EXAMPLE };
  const count = m[1] === "" ? 1 : Number(m[1]);
  const sides = Number(m[2]);
  const mod = m[3] ? Number(m[3]) : 0;
  if (count < 1 || count > 100 || sides < 1) return { ok: false, label: EXAMPLE };
  const min = count + mod;
  const max = count * sides + mod;
  return { ok: true, min, max, label: `Rolls ${String(min)}–${String(max)}` };
}
