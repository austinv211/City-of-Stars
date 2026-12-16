import type { AddOnListing } from "@/addons/sdk";
import { WildFormsArt } from "./Art";
export const listing: AddOnListing = {
  id: "wild-forms",
  name: "Wild Forms",
  tagline: "Become the beast, then something more.",
  description:
    "Wild Shape with spectacle: a leaf-burst transformation scene, an icon for every creature group, and a picture for each of your forms. Fill Evolution in Wild Shape to earn an ultimate form. Custom forms are on the way.",
  adds: [
    "Transformation scene",
    "Form art",
    "Creature icons",
    "Evolution",
    "Ultimate forms",
  ],
  Art: WildFormsArt,
  status: "available",
};
