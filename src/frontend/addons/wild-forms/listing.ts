import type { AddOnListing } from "@/addons/sdk";
import { WildFormsArt } from "./Art";
export const listing: AddOnListing = {
  id: "wild-forms",
  name: "Wild Forms",
  tagline: "Become the beast, then something more.",
  description:
    "Wild Shape with spectacle: a transformation scene, art for every form, custom forms the DM approves, and ultimate forms a druid unlocks as the evolution meter fills.",
  adds: [
    "Transformation scenes",
    "Form art",
    "Custom forms",
    "Ultimate forms",
    "Evolution meter",
  ],
  Art: WildFormsArt,
  status: "coming-soon",
};
