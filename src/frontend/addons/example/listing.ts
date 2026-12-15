import type { AddOnListing } from "@/addons/sdk";
import { ExampleArt } from "./Art";

/** The test add-on (R10): dev and e2e builds only (decision 0050). */
export const listing: AddOnListing = {
  id: "example",
  name: "Example",
  tagline: "Every slot and hook, for testing.",
  description:
    "A test add-on that fills every place an add-on can reach. It keeps the contract honest in CI.",
  adds: ["Focus meter", "Sheet panel", "Card badge", "Encounter section", "Rest hook"],
  Art: ExampleArt,
  status: "available",
};
