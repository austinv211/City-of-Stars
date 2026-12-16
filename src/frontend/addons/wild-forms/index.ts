import { CONTRACT_VERSION, type AddOn } from "@/addons/sdk";
import { FormArtPanel } from "./FormArtPanel";
import { FormPortrait } from "./FormPortrait";
import { meta } from "./meta";

/**
 * Wild Forms (plan wild-forms-addon): the transformation scene and form art
 * (3b). Custom and ultimate forms and the evolution meter come in 3c.
 * Turned off, Wild Shape works by the rules alone (decision 0031).
 */
const wildForms: AddOn = {
  ...meta,
  contractVersion: CONTRACT_VERSION,
  mechanics: {},
  slots: {
    portrait: FormPortrait,
    sheetPanel: FormArtPanel,
  },
};

export default wildForms;
