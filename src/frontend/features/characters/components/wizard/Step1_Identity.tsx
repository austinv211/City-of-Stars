import { Button } from "@/core/components/ui/button";
import { Input } from "@/core/components/ui/input";
import { Label } from "@/core/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/components/ui/select";
import type { RulesetIndex } from "@/lib/ruleset/engine";
import type { WizardState, WizardAction } from "../../types/character.types";

interface Props {
  state: WizardState;
  dispatch: React.Dispatch<WizardAction>;
  onNext: () => void;
  ruleset: RulesetIndex;
}

const byName = <T extends { name: string }>(items: T[]) =>
  [...items].sort((a, b) => a.name.localeCompare(b.name));

export function Step1_Identity({ state, dispatch, onNext, ruleset }: Props) {
  const species = ruleset.get("species", state.species);
  const cls = ruleset.get("class", state.characterClass);
  const isValid = state.name.trim().length > 0 && !!species && !!cls;

  function set(field: keyof WizardState, value: string) {
    dispatch({ type: "SET_FIELD", field, value });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="char-name">Character Name</Label>
        <Input
          id="char-name"
          placeholder="Enter your character's name"
          value={state.name}
          onChange={(e) => set("name", e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="char-species">Species</Label>
        <Select value={state.species} onValueChange={(v) => set("species", v)}>
          <SelectTrigger id="char-species">
            <SelectValue placeholder="Choose a species" />
          </SelectTrigger>
          <SelectContent>
            {byName(ruleset.all("species")).map((s) => (
              <SelectItem key={s.key} value={s.key}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {species ? (
          <p className="text-xs text-muted-foreground">
            {species.creatureType} · {species.sizes.join(" or ")} · Speed{" "}
            {species.speed} ft
            <span className="block italic">{species.summary}</span>
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            2024 rules: your ability increases come from your background, not your
            species.
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="char-class">Class</Label>
        <Select
          value={state.characterClass}
          onValueChange={(v) => set("characterClass", v)}
        >
          <SelectTrigger id="char-class">
            <SelectValue placeholder="Choose a class" />
          </SelectTrigger>
          <SelectContent>
            {byName(ruleset.all("class")).map((c) => (
              <SelectItem key={c.key} value={c.key}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {cls && (
          <p className="text-xs text-muted-foreground">
            Hit die d{cls.hitDie} · Primary ability{" "}
            {cls.primaryAbilities
              .map((a) => a.charAt(0).toUpperCase() + a.slice(1))
              .join(" or ")}{" "}
            · Subclass at level {cls.subclassLevel}
            <span className="block italic">{cls.summary}</span>
          </p>
        )}
      </div>

      <Button className="w-full" disabled={!isValid} onClick={onNext}>
        Next: Background
      </Button>
    </div>
  );
}
