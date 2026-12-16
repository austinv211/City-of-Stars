/** Wild Forms' identity and data version, shared by its module and slots. */
export const meta = { id: "wild-forms", version: 1 };

/**
 * A character's Wild Forms data: a picture per form key (decision 0058) and
 * the ultimate presets the DM unlocked, which stay unlocked (decision 0060).
 */
export interface FormArtData {
  art: Record<string, string>;
  unlocked?: string[];
}

export const NO_ART: FormArtData = { art: {} };
