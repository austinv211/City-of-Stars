import type { AddOnListing } from "@/addons/sdk";
import { CrimsonThirstArt } from "./Art";

/** The vampire add-on, named Crimson Thirst (decision 0051). */
export const listing: AddOnListing = {
  id: "crimson-thirst",
  name: "Crimson Thirst",
  tagline: "Hunger, frenzy and the price of blood.",
  description:
    "For characters who become vampires. Hunger rises, frenzy threatens at the table, and healing costs Hunger instead of rest. The DM can turn a character, by blood, at 0 HP.",
  adds: [
    "Hunger meter",
    "Feeding",
    "Frenzy saves",
    "Healing paid in Hunger",
    "Turning",
  ],
  Art: CrimsonThirstArt,
  status: "coming-soon",
};
