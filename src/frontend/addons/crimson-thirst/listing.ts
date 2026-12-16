import type { AddOnListing } from "@/addons/sdk";
import { CrimsonThirstArt } from "./Art";

/**
 * The vampire add-on, named Crimson Thirst (decision 0051). The card lists
 * what has shipped; frenzy, feeding and the rest scene join it in 4b–4d
 * (decision 0071).
 */
export const listing: AddOnListing = {
  id: "crimson-thirst",
  name: "Crimson Thirst",
  tagline: "Hunger, frenzy and the price of blood.",
  description:
    "For characters who become vampires. Healing costs Hunger instead of rest, and everyone at the table can see how hungry they are. The DM turns characters, or lets players start as one.",
  adds: ["Hunger meter", "Healing paid in Hunger", "Turning"],
  Art: CrimsonThirstArt,
  status: "available",
};
