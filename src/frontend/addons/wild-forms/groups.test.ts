import { describe, expect, it } from "vitest";
import srd from "../../../../content/rulesets/dnd-2024/monsters/srd.json";
import { groupOf } from "./groups";

/** Plan wild-forms-addon R3, decision 0057: one icon per creature group. */
describe("groupOf (R3)", () => {
  it.each([
    ["wolf", "Canine"],
    ["dire-wolf", "Canine"],
    ["giant-wolf-spider", "Spider"],
    ["brown-bear", "Bear"],
    ["saber-toothed-tiger", "Feline"],
    ["blood-hawk", "Bird"],
    ["giant-rat", "Rodent"],
    ["riding-horse", "Hoofed"],
    ["giant-constrictor-snake", "Reptile"],
    ["tyrannosaurus-rex", "Reptile"],
    ["reef-shark", "Sea"],
    ["killer-whale", "Sea"],
    ["swarm-of-insects", "Insect"],
    ["giant-scorpion", "Spider"],
    ["ape", "Other"],
  ])("R3: %s is in the %s group", (key, group) => {
    expect(groupOf(key).name).toBe(group);
  });

  it("R3: only beasts with no group in decision 0057 fall back to Other", () => {
    const beasts = (srd as { key: string; type: string }[]).filter((m) =>
      /beast/i.test(m.type),
    );
    const other = beasts
      .filter((b) => groupOf(b.key).name === "Other")
      .map((b) => b.key);
    expect(other.sort()).toEqual([
      "ape",
      "baboon",
      "bat",
      "elephant",
      "giant-ape",
      "giant-bat",
      "mammoth",
      "swarm-of-bats",
    ]);
  });

  it("R3: a form the rules don't know still gets an icon", () => {
    expect(groupOf("homebrew-thing").name).toBe("Other");
  });
});
