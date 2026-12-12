import { buildCharacter, indexContent, type Selection } from "./engine";
import { content } from "./engine.fixtures";

/** Shared by the engine test files: the fixture ruleset and a default build. */
export const ruleset = indexContent(content);

export function select(overrides: Partial<Selection> = {}): Selection {
  return {
    species: "elf",
    background: "criminal",
    class: "rogue",
    subclass: null,
    level: 1,
    backgroundAbilities: { dexterity: 2, intelligence: 1 },
    ...overrides,
  };
}

export const optionsAt = (b: ReturnType<typeof buildCharacter>, path: string) =>
  b.pending.find((p) => p.path === path)?.options.map((o) => o.value) ?? [];
