import { useState } from "react";
import { Button } from "@/core/components/ui/button";
import type { RulesetIndex } from "@/lib/ruleset/engine";
import { useRuleset } from "../hooks/useRuleset";
import { useSheetChoices } from "../hooks/useSheetChoices";
import { subclassChoice } from "../lib/subclassChoice";
import type { CharacterWithScores } from "../types/character.types";
import { ChoiceList } from "./choices/ChoiceList";
import { ChoicePicker } from "./choices/ChoicePicker";

interface Props {
  character: CharacterWithScores;
  onChanged: () => void;
}

function countText(choices: number, missing: number): string {
  const parts = [];
  if (choices)
    parts.push(`${String(choices)} choice${choices === 1 ? "" : "s"} to make`);
  if (missing)
    parts.push(`${String(missing)} missing grant${missing === 1 ? "" : "s"}`);
  return parts.join(" · ");
}

type SheetChoices = ReturnType<typeof useSheetChoices>;

/** The picks and the missing grants, shown once the player opens the prompt. */
function PromptBody({ s, ruleset }: { s: SheetChoices; ruleset: RulesetIndex }) {
  const hasChoices = s.choices.length > 0 || s.askSubclass;
  return (
    <>
      <p className="text-sm text-muted-foreground">
        Your class, species and background offer picks this sheet doesn't have yet.
      </p>
      {s.askSubclass && (
        <ChoicePicker
          choice={subclassChoice(ruleset, s.classKey, s.subclass)}
          onChange={(values) => s.setSubclass(values[0] ?? null)}
        />
      )}
      {s.choices.length > 0 && <ChoiceList choices={s.choices} onChange={s.onChoice} />}
      {hasChoices && (
        <Button
          className="h-11 w-full"
          disabled={!s.unsaved || s.busy}
          onClick={() => void s.save()}
        >
          {s.busy ? "Saving…" : "Save choices"}
        </Button>
      )}

      {s.missing.length > 0 && (
        <div className="space-y-2 border-t pt-4">
          <h3 className="text-sm font-semibold">Missing from this sheet</h3>
          <ul className="text-sm text-muted-foreground">
            {s.missing.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <Button
            variant="outline"
            className="h-11 w-full"
            disabled={s.busy}
            onClick={() => void s.applyMissing()}
          >
            Apply missing grants
          </Button>
        </div>
      )}
    </>
  );
}

function Prompt({ character, ruleset, onChanged }: Props & { ruleset: RulesetIndex }) {
  const s = useSheetChoices(character, ruleset, onChanged);
  // Collapsed by default: a legacy sheet can have many, and the sheet comes first.
  const [open, setOpen] = useState(false);
  const pending =
    s.choices.filter((c) => c.remaining > 0).length + (s.askSubclass ? 1 : 0);
  const hasChoices = s.choices.length > 0 || s.askSubclass;
  if (!s.ready || (!hasChoices && s.missing.length === 0)) return null;

  return (
    <section
      aria-labelledby="choices-to-make"
      className="space-y-4 rounded-lg border border-primary/60 bg-primary/5 p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="choices-to-make" className="font-semibold">
            Choices to make
          </h2>
          <p className="text-sm text-muted-foreground">
            {countText(pending, s.missing.length)}
          </p>
        </div>
        <Button
          variant={open ? "ghost" : "default"}
          className="h-11 shrink-0"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? "Hide" : "Review"}
        </Button>
      </div>
      {open && <PromptBody s={s} ruleset={ruleset} />}

      {s.error && (
        <p role="alert" className="text-sm text-destructive">
          {s.error}
        </p>
      )}
    </section>
  );
}

/** Decision 0006: what the rules say this character still needs, for its owner. */
export function ChoicesPrompt(props: Props) {
  const { ruleset } = useRuleset();
  return ruleset ? <Prompt {...props} ruleset={ruleset} /> : null;
}
