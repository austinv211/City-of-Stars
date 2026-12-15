import type { AddOnListing } from "@/addons/sdk";
import { WildFormsArt } from "./Art";
export const listing: AddOnListing = {
  id: "wild-forms",
  name: "Wild Forms",
  tagline: "Become the beast, then something more.",
  description:
    "Wild Shape with spectacle: a leaf-burst transformation scene, an icon for every creature group, and a picture for each of your forms. Custom and ultimate forms are on the way.",
  adds: ["Transformation scene", "Form art", "Creature icons"],
  Art: WildFormsArt,
  status: "available",
};
