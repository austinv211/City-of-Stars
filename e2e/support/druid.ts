import type { Database } from "../../src/frontend/types/database";
import { admin, must } from "./admin";

type CharacterUpdate = Database["public"]["Tables"]["characters"]["Update"];

/** A level 3 Druid who knows the Wolf and Rat forms, with 2 of 2 uses. */
export async function makeDruid(id: string) {
  const db = admin();
  await db
    .from("character_resources")
    .delete()
    .eq("character_id", id)
    .eq("name", "Wild Shape");
  await db
    .from("character_features")
    .delete()
    .eq("character_id", id)
    .eq("name", "Wild Shape");
  // The sheet lists known forms inside the Wild Shape feature's row.
  must(
    await db
      .from("character_features")
      .insert({ character_id: id, name: "Wild Shape", level_gained: 2 })
      .select("id")
      .single(),
    "feature",
  );
  must(
    await db
      .from("characters")
      .update({
        class: "Druid",
        level: 3,
        hp_current: 20,
        hp_temp: 0,
        hit_dice_current: 3,
        conditions: [],
        transformation: null,
        build: {
          ruleset: "dnd-2024",
          selection: {
            species: "human",
            background: "sage",
            class: "druid",
            subclass: null,
            level: 3,
            backgroundAbilities: {},
          },
          decisions: { "class:druid/wild-shape-forms-2": ["wolf", "rat"] },
        },
      })
      .eq("id", id)
      .select("id")
      .single(),
    "druid",
  );
  must(
    await db
      .from("character_resources")
      .insert({ character_id: id, name: "Wild Shape", current: 2, max: 2 })
      .select("id")
      .single(),
    "uses",
  );
}

export async function setCharacter(id: string, values: CharacterUpdate) {
  must(
    await admin().from("characters").update(values).eq("id", id).select("id").single(),
    "character",
  );
}

export async function setUses(id: string, current: number) {
  must(
    await admin()
      .from("character_resources")
      .update({ current })
      .eq("character_id", id)
      .eq("name", "Wild Shape")
      .select("id")
      .single(),
    "uses",
  );
}

/** Sets a character's Evolution (Wild Forms' bundle meter) directly. */
export async function setEvolution(
  campaignId: string,
  characterId: string,
  value: number,
) {
  const db = admin();
  const meter = must(
    await db
      .from("campaign_meters")
      .select("id")
      .eq("campaign_id", campaignId)
      .eq("addon_key", "evolution")
      .single(),
    "evolution meter",
  );
  must(
    await db
      .from("meter_values")
      .upsert(
        { meter_id: meter.id, character_id: characterId, value },
        { onConflict: "meter_id,character_id" },
      )
      .select("id")
      .single(),
    "evolution",
  );
}
