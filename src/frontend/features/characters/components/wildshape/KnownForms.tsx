import { useState } from "react";
import { PawPrint } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/core/components/ui/dialog";
import type { MonsterContent } from "@/lib/ruleset/schema";
import { formHint } from "@/lib/ruleset/wildShape";
import { useWildShapeContext } from "../../context/wildShape";
import { useFormBlocks } from "../../hooks/useFormBlocks";
import { BeastStatBlock } from "./BeastStatBlock";

/**
 * The Wild Shape row's known forms (decision 0020): each with its stat block,
 * and Shape-shift for whoever may play the character. Forms an add-on's DM
 * granted are known on top of the Druid's picks (decision 0064).
 */
export function KnownForms({ keys }: { keys: readonly string[] }) {
  const shape = useWildShapeContext();
  const [open, setOpen] = useState<MonsterContent | null>(null);
  const all = [...new Set([...keys, ...(shape?.granted ?? [])])];
  const { block } = useFormBlocks(all);
  const forms = all.flatMap((k) => {
    const m = block(k);
    return m ? [m] : [];
  });
  if (forms.length === 0) return null;
  return (
    <div className="mt-2 space-y-1">
      <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Known forms
      </h5>
      <ul className="space-y-1">
        {forms.map((f) => (
          <li key={f.key} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="min-w-0 basis-full sm:basis-auto sm:flex-1">
              <span className="font-medium">{f.name}</span>
              <span className="block text-xs text-muted-foreground">{formHint(f)}</span>
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-11"
              onClick={() => setOpen(f)}
            >
              Stat block
            </Button>
            {shape?.canShift && !shape.change && (
              <Button
                variant="outline"
                size="sm"
                className="h-11 gap-1.5"
                disabled={shape.busy}
                aria-label={`Shape-shift into ${f.name}`}
                onClick={() => void shape.shift(f.key)}
              >
                <PawPrint className="h-4 w-4" aria-hidden />
                Shape-shift
              </Button>
            )}
          </li>
        ))}
      </ul>
      {shape?.error && (
        <p role="alert" className="text-sm text-destructive">
          {shape.error}
        </p>
      )}
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{open?.name}</DialogTitle>
          </DialogHeader>
          {open && <BeastStatBlock form={open} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
