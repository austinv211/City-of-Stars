import {
  BedSingle,
  Cat,
  Coffee,
  Dog,
  FlameKindling,
  Flower2,
  Guitar,
  Sprout,
  type LucideIcon,
} from "lucide-react";

/** How a scene's particles move (decision 0065). */
export type RestMotion = "rise" | "twinkle" | "breathe" | "notes" | "leaves";

export interface RestScene {
  id: string;
  name: string;
  /** What the picker says the scene shows. */
  line: string;
  Icon: LucideIcon;
  hue: number;
  motion: RestMotion;
  /** How it's announced: "Short rest, by the campfire." */
  says: string;
}

/** The eight scenes from demo 4a (decision 0065). Any character can pick any. */
export const REST_SCENES: readonly RestScene[] = [
  { id: "campfire", name: "By the campfire", line: "Embers rise from a small fire", Icon: FlameKindling, hue: 55, motion: "rise", says: "by the campfire" },
  { id: "bedroll", name: "Bedroll under the stars", line: "Stars come out overhead", Icon: BedSingle, hue: 275, motion: "twinkle", says: "under the stars" },
  { id: "meditation", name: "Quiet meditation", line: "Slow breaths, rings of calm", Icon: Flower2, hue: 310, motion: "breathe", says: "in quiet meditation" },
  { id: "cat", name: "Curled up like a cat", line: "A cat curls and breathes slow", Icon: Cat, hue: 35, motion: "breathe", says: "curled up like a cat" },
  { id: "dog", name: "Dog at your feet", line: "A loyal dog settles in", Icon: Dog, hue: 70, motion: "breathe", says: "with a dog at their feet" },
  { id: "tea", name: "Tea and a book", line: "Steam curls from a cup", Icon: Coffee, hue: 85, motion: "rise", says: "with tea and a book" },
  { id: "song", name: "A song by the fire", line: "Notes drift up from a guitar", Icon: Guitar, hue: 20, motion: "notes", says: "with a song by the fire" },
  { id: "sprout", name: "Tending a sprout", line: "New leaves drift up", Icon: Sprout, hue: 145, motion: "leaves", says: "tending a sprout" },
];

export const DEFAULT_REST_SCENE = "campfire";

/** The scene a character picked, or the campfire if they haven't. */
export function restSceneOf(id: string | undefined): RestScene {
  return REST_SCENES.find((s) => s.id === id) ?? REST_SCENES[0];
}

export type RestKind = "short" | "long";

/** 2 s for a short rest, 3.2 s at night for a long one, 0.9 s with reduced motion. */
export function restMs(kind: RestKind, reduced: boolean): number {
  if (reduced) return 900;
  return kind === "long" ? 3200 : 2000;
}

/** One particle: where it starts, as a percentage of the portrait, and when. */
export interface RestBit {
  x: number;
  y: number;
  size: number;
  delay: number;
}

/** A fixed jitter, not Math.random, so every play is the same scene. */
const jitter = (i: number, n: number) => ((i * 7919 + n * 104729) % 97) / 97;

const BIT_SIZE: Record<RestMotion, number> = { rise: 6, twinkle: 6, notes: 14, leaves: 11, breathe: 0 };

/** Ten particles for the scene's motion; breathing uses rings instead. */
export function restBits(scene: RestScene, ms: number): RestBit[] {
  if (scene.motion === "breathe") return [];
  const sky = scene.motion === "twinkle";
  return Array.from({ length: 10 }, (_, i) => ({
    x: Math.round(12 + jitter(i, 3) * 70),
    y: Math.round(sky ? 8 + jitter(i, 4) * 70 : 45 + jitter(i, 4) * 40),
    size: Math.round(BIT_SIZE[scene.motion] + jitter(i, 1) * 6),
    delay: Math.round(jitter(i, 2) * ms * 0.45),
  }));
}

/** What a rest tells the campaign's other screens (decision 0068). */
export interface RestSignal {
  characterId: string;
  kind: RestKind;
  scene?: string;
}

/** A signal can come from any screen, so only a well-formed one is played. */
export function readRestSignal(data: unknown): RestSignal | null {
  if (typeof data !== "object" || data === null) return null;
  const d = data as Record<string, unknown>;
  if (typeof d.characterId !== "string") return null;
  if (d.kind !== "short" && d.kind !== "long") return null;
  return {
    characterId: d.characterId,
    kind: d.kind,
    scene: typeof d.scene === "string" ? d.scene : undefined,
  };
}
