import {
  Bird,
  Bug,
  Cat,
  Dog,
  Fish,
  PawPrint,
  Rat,
  Turtle,
  type LucideIcon,
} from "lucide-react";
import { BearFace, Elk, Spider } from "./labIcons";

/** A creature group: its default icon and accent hue (decision 0057). */
export interface CreatureGroup {
  name: string;
  Icon: LucideIcon;
  /** OKLCH hue for the tile and frame. */
  hue: number;
}

/**
 * Keyword tests on a form's key, first match wins. Order matters: spiders
 * come before canines so the Giant Wolf Spider is a spider.
 */
const GROUPS: (CreatureGroup & { match: RegExp })[] = [
  { name: "Spider", Icon: Spider, hue: 300, match: /spider|scorpion/ },
  { name: "Insect", Icon: Bug, hue: 330, match: /centipede|wasp|beetle|insect/ },
  { name: "Bear", Icon: BearFace, hue: 50, match: /bear/ },
  { name: "Feline", Icon: Cat, hue: 85, match: /(^|-)cat$|lion|panther|tiger/ },
  { name: "Canine", Icon: Dog, hue: 155, match: /wolf|jackal|hyena|mastiff/ },
  {
    name: "Bird",
    Icon: Bird,
    hue: 230,
    match: /hawk|eagle|owl|raven|vulture|pteranodon/,
  },
  { name: "Rodent", Icon: Rat, hue: 20, match: /rat|badger|weasel/ },
  {
    name: "Hoofed",
    Icon: Elk,
    hue: 120,
    match: /deer|elk|goat|horse|pony|mule|camel|boar|rhinoceros|hippopotamus/,
  },
  {
    name: "Reptile",
    Icon: Turtle,
    hue: 180,
    match: /lizard|crocodile|snake|frog|toad|archelon|saurus|tops|rex/,
  },
  {
    name: "Sea",
    Icon: Fish,
    hue: 210,
    match: /shark|piranha|seahorse|octopus|crab|whale/,
  },
];

const OTHER: CreatureGroup = { name: "Other", Icon: PawPrint, hue: 260 };

export function groupOf(formKey: string): CreatureGroup {
  return GROUPS.find((g) => g.match.test(formKey)) ?? OTHER;
}
