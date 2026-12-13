import type { MonsterContent } from "@/lib/ruleset/schema";
import { abilityModifier } from "../../types/character.types";

const ABILITIES = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
] as const;

const signed = (n: number) => (n >= 0 ? `+${String(n)}` : String(n));

/** A Beast's stat block, for picking and using Wild Shape forms (decision 0020). */
export function BeastStatBlock({ form }: { form: MonsterContent }) {
  return (
    <div className="space-y-3 text-sm">
      <p className="text-muted-foreground">{form.summary}</p>
      <dl className="grid grid-cols-3 gap-2">
        <Fact label="AC" value={String(form.ac)} />
        <Fact label="HP" value={String(form.hp)} />
        <Fact label="Speed" value={form.speed} />
      </dl>
      <dl className="grid grid-cols-6 gap-1 text-center">
        {ABILITIES.map((a) => (
          <div key={a}>
            <dt className="text-xs text-muted-foreground">
              {a.slice(0, 3).toUpperCase()}
            </dt>
            <dd>
              {form.scores[a]} ({signed(abilityModifier(form.scores[a]))})
            </dd>
          </div>
        ))}
      </dl>
      {form.senses && <p className="text-muted-foreground">{form.senses}</p>}
      <Entries title="Traits" entries={form.traits} />
      <Entries title="Actions" entries={form.actions} />
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Entries({
  title,
  entries,
}: {
  title: string;
  entries: readonly { name: string; desc: string }[];
}) {
  if (entries.length === 0) return null;
  return (
    <section>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h4>
      {entries.map((e) => (
        <p key={e.name} className="mt-1">
          <span className="font-medium">{e.name}.</span> {e.desc}
        </p>
      ))}
    </section>
  );
}
