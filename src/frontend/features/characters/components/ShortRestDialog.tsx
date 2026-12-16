import { useState } from "react";
import { Loader2, Sun } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/components/ui/dialog";

interface Props {
  hitDiceCurrent: number;
  hitDieSize: number;
  conMod: number;
  /** An add-on's reason this rest heals nothing (decision 0079), or null. */
  limit: string | null;
  resting: boolean;
  /** Spends the dice and rests; resolves to the HP healed. */
  onRest: (dice: number) => Promise<number>;
  onClose: (rested: boolean) => void;
}

/** A Short Rest: spend Hit Dice to heal, unless an add-on says this rest heals nothing. */
export function ShortRestDialog({
  hitDiceCurrent,
  hitDieSize,
  conMod,
  limit,
  resting,
  onRest,
  onClose,
}: Props) {
  const [dice, setDice] = useState(Math.min(1, hitDiceCurrent));
  const [healed, setHealed] = useState<number | null>(null);
  const each = `1d${String(hitDieSize)}${conMod >= 0 ? "+" : ""}${String(conMod)}`;

  async function rest() {
    setHealed(await onRest(limit ? 0 : dice));
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose(healed !== null)}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sun className="h-4 w-4" /> Short Rest
          </DialogTitle>
        </DialogHeader>

        {healed === null ? (
          limit ? (
            <p role="status" className="py-2 text-sm text-muted-foreground">
              This rest restores no HP or Hit Dice. {limit}
            </p>
          ) : (
            <DiceChooser
              dice={dice}
              max={hitDiceCurrent}
              hitDieSize={hitDieSize}
              each={each}
              onChange={setDice}
            />
          )
        ) : limit ? (
          <p className="py-4 text-center text-sm">Rested. Slots and features are back.</p>
        ) : (
          <div className="space-y-2 py-4 text-center">
            <p className="text-3xl font-black text-success">+{healed} HP</p>
            <p className="text-sm text-muted-foreground">
              Healed from {dice} hit {dice === 1 ? "die" : "dice"}
            </p>
          </div>
        )}

        <DialogFooter>
          {healed === null ? (
            <>
              <Button variant="ghost" onClick={() => onClose(false)}>
                Cancel
              </Button>
              <Button disabled={(!limit && dice <= 0) || resting} onClick={() => void rest()}>
                {resting && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
                Rest
              </Button>
            </>
          ) : (
            <Button onClick={() => onClose(true)}>Done</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DiceChooser({
  dice,
  max,
  hitDieSize,
  each,
  onChange,
}: {
  dice: number;
  max: number;
  hitDieSize: number;
  each: string;
  onChange: (n: number) => void;
}) {
  return (
    <div className="space-y-4 py-2">
      <p className="text-sm text-muted-foreground">
        Spend hit dice to recover HP. You have{" "}
        <span className="font-semibold text-foreground">{max}</span> d{hitDieSize} remaining.
      </p>
      <div className="flex items-center gap-3">
        <span className="text-sm">Dice to spend:</span>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="h-7 w-7 p-0"
            disabled={dice <= 0}
            onClick={() => onChange(Math.max(0, dice - 1))}
          >
            −
          </Button>
          <span className="w-6 text-center font-bold">{dice}</span>
          <Button
            size="sm"
            variant="outline"
            className="h-7 w-7 p-0"
            disabled={dice >= max}
            onClick={() => onChange(Math.min(max, dice + 1))}
          >
            +
          </Button>
        </div>
        <span className="text-xs text-muted-foreground">(each: {each}, min 1)</span>
      </div>
    </div>
  );
}
