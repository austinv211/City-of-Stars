import { Button } from "@/core/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  hitDie: number;
  conMod: number;
  /** The die result rolled, or null while taking the average. */
  roll: number | null;
  method: "average" | "roll";
  onMethod: (method: "average" | "roll") => void;
  onRoll: () => void;
  gain: number;
  /** HP earlier levels gain from a higher Constitution modifier or Tough. */
  earlier: number;
  hpMax: number | null;
}

const sign = (n: number) => (n >= 0 ? `+${String(n)}` : String(n));

/** Level-up step 2: take the average or roll the hit die. */
export function HpStep(props: Props) {
  const { hitDie, conMod, roll, method, onMethod, onRoll, gain, earlier, hpMax } =
    props;
  const average = Math.floor(hitDie / 2) + 1;
  const card = (active: boolean) =>
    cn(
      "flex-1 rounded-lg border-2 p-3 text-left transition-colors",
      active ? "border-primary bg-primary/5" : "border-transparent bg-muted/40",
    );
  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Hit point increase</h3>
      <p className="text-sm text-muted-foreground">
        Hit die <strong>d{hitDie}</strong>, Constitution modifier{" "}
        <strong>{sign(conMod)}</strong>.
      </p>
      <div role="radiogroup" aria-label="Hit points" className="flex gap-3">
        <button
          type="button"
          role="radio"
          aria-checked={method === "average"}
          className={card(method === "average")}
          onClick={() => onMethod("average")}
        >
          <span className="block text-sm font-semibold">Take average</span>
          <span className="mt-1 block text-2xl font-black text-primary">
            {sign(Math.max(1, average + conMod))}
          </span>
          <span className="block text-xs text-muted-foreground">
            {average}
            {sign(conMod)} (min 1)
          </span>
        </button>
        <div className={card(method === "roll")}>
          <span className="block text-sm font-semibold">Roll d{hitDie}</span>
          <span
            className={cn(
              "mt-1 block text-2xl font-black",
              roll === null ? "text-muted-foreground/40" : "text-primary",
            )}
          >
            {roll === null ? "?" : sign(Math.max(1, roll + conMod))}
          </span>
          <Button
            size="sm"
            variant="outline"
            className="mt-1.5 h-11 w-full"
            disabled={roll !== null}
            onClick={onRoll}
          >
            {roll === null ? "Roll" : "Rolled"}
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        HP max {hpMax ?? "?"} → {(hpMax ?? 0) + gain}
        {earlier !== 0 && ` (${sign(earlier)} for earlier levels)`}
      </p>
    </div>
  );
}
