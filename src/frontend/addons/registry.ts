import type { AddOnEntry } from "@/addons/sdk";
import { listing as crimsonThirst } from "./crimson-thirst/listing";
import { listing as example } from "./example/listing";
import { listing as wildForms } from "./wild-forms/listing";

/**
 * Every add-on the app ships (R2). Listings are eager and small; modules
 * load only for campaigns that switch them on. The app passes this to
 * AddOnsProvider; nothing else imports it.
 */
const released: AddOnEntry[] = [
  { listing: wildForms, load: () => import("./wild-forms") },
  { listing: crimsonThirst, load: () => import("./crimson-thirst") },
];

/** The test add-on is registered in dev and e2e builds only (decision 0050). */
const showExample = import.meta.env.DEV || import.meta.env.MODE === "e2e";

export const registry: AddOnEntry[] = showExample
  ? [{ listing: example, load: () => import("./example") }, ...released]
  : released;
