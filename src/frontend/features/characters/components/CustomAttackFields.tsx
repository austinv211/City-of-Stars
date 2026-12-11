import { Input } from "@/core/components/ui/input";
import { Label } from "@/core/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/components/ui/select";
import { MASTERY_PROPERTIES } from "../data/rules2024";
import { DAMAGE_TYPES, DICE_SIDES, type AttackDraft } from "../lib/attackDraft";

/** The numbers and traits of a hand-made attack. */

type Flag = "is_ranged" | "is_spell" | "is_finesse" | "is_thrown" | "is_light";
const FLAGS: [Flag, string][] = [
  ["is_ranged", "Ranged"],
  ["is_spell", "Spell / Cantrip"],
  ["is_finesse", "Finesse"],
  ["is_thrown", "Thrown"],
  ["is_light", "Light (two-weapon)"],
];

const NONE = "__none__";
const dieOptions = DICE_SIDES.map((s): [string, string] => [
  String(s),
  `d${String(s)}`,
]);

function NumberField(props: {
  id: string;
  label: string;
  value: number;
  min?: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={props.id}>{props.label}</Label>
      <Input
        id={props.id}
        type="number"
        min={props.min}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
    </div>
  );
}

function OptionField(props: {
  id: string;
  label: string;
  value: string;
  options: [string, string][];
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={props.id}>{props.label}</Label>
      <Select value={props.value} onValueChange={props.onChange}>
        <SelectTrigger id={props.id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {props.options.map(([value, text]) => (
            <SelectItem key={value} value={value} className="capitalize">
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

interface Props {
  draft: AttackDraft;
  set: <K extends keyof AttackDraft>(field: K, value: AttackDraft[K]) => void;
}

export function CustomAttackFields({ draft, set }: Props) {
  return (
    <div className="space-y-4 border-t pt-4">
      <div className="grid grid-cols-2 gap-3">
        <NumberField
          id="attack-mod"
          label="Attack Roll Modifier"
          value={draft.attack_modifier}
          onChange={(n) => set("attack_modifier", n)}
        />
        <OptionField
          id="attack-damage-type"
          label="Damage Type"
          value={draft.damage_type}
          options={DAMAGE_TYPES.map((t) => [t, t])}
          onChange={(v) => set("damage_type", v)}
        />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <NumberField
          id="attack-dice-count"
          label="Dice Count"
          min={1}
          value={draft.dice_count}
          onChange={(n) => set("dice_count", n)}
        />
        <OptionField
          id="attack-dice-sides"
          label="Dice Sides"
          value={String(draft.dice_sides)}
          options={dieOptions}
          onChange={(v) => set("dice_sides", Number(v))}
        />
        <NumberField
          id="attack-damage-mod"
          label="Damage Bonus"
          value={draft.damage_modifier}
          onChange={(n) => set("damage_modifier", n)}
        />
      </div>
      <div className="flex flex-wrap gap-4">
        {FLAGS.map(([field, label]) => (
          <div key={field} className="flex items-center gap-2">
            <input
              type="checkbox"
              id={field}
              checked={draft[field]}
              onChange={(e) => set(field, e.target.checked)}
              className="h-4 w-4"
            />
            <Label htmlFor={field}>{label}</Label>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <OptionField
          id="attack-mastery"
          label="Mastery"
          value={draft.mastery || NONE}
          options={[
            [NONE, "None"],
            ...MASTERY_PROPERTIES.map((m): [string, string] => [m, m]),
          ]}
          onChange={(v) => set("mastery", v === NONE ? "" : v)}
        />
        <OptionField
          id="attack-versatile"
          label="Versatile two-handed die"
          value={String(draft.versatile_sides)}
          options={[["0", "None"], ...dieOptions]}
          onChange={(v) => set("versatile_sides", Number(v))}
        />
      </div>
    </div>
  );
}
