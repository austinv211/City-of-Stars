import { beforeAll, describe, expect, it } from "vitest";
import { anonClient, service, signedIn, USERS, type Client } from "./clients";

/**
 * R7: ruleset content is loaded by migrations only. Players read it to build
 * characters but must never be able to change the rules.
 */

let player: Client;

beforeAll(async () => {
  player = await signedIn(USERS.player1);
});

describe("ruleset_content", () => {
  it("R7: holds the synced dnd-2024 content", async () => {
    const { count } = await service
      .from("ruleset_content")
      .select("key", { count: "exact", head: true })
      .eq("ruleset", "dnd-2024")
      .eq("kind", "subclass");
    expect(count).toBe(48);
  });

  it("R7: is readable by a signed-in player", async () => {
    const { data, error } = await player
      .from("ruleset_content")
      .select("key")
      .eq("ruleset", "dnd-2024")
      .eq("kind", "class");
    expect(error).toBeNull();
    expect(data).toHaveLength(12);
  });

  it("R7: is hidden from anonymous callers", async () => {
    const { data } = await anonClient().from("ruleset_content").select("key").limit(1);
    expect(data ?? []).toHaveLength(0);
  });

  it("R7: can't be changed by a player", async () => {
    await player
      .from("ruleset_content")
      .update({ data: { hacked: true } })
      .eq("ruleset", "dnd-2024")
      .eq("kind", "class")
      .eq("key", "fighter");
    await player.from("ruleset_content").delete().eq("ruleset", "dnd-2024");
    const { data } = await service
      .from("ruleset_content")
      .select("data")
      .eq("ruleset", "dnd-2024")
      .eq("kind", "class")
      .eq("key", "fighter")
      .single();
    expect(data?.data).toMatchObject({ key: "fighter" });
  });
});
