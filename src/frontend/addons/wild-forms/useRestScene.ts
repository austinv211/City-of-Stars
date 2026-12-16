import { useEffect, useState } from "react";
import { useCampaignSignal } from "@/addons/sdk";
import {
  readRestSignal,
  restMs,
  restSceneOf,
  type RestKind,
  type RestScene,
} from "./restScenes";

/** A rest being played on this portrait. */
export interface Playing {
  run: number;
  kind: RestKind;
  scene: RestScene;
}

/**
 * Plays the character's rest scene when their campaign hears they rested
 * (decision 0068), on whichever screen shows them.
 */
export function useRestScene(
  campaignId: string,
  characterId: string,
  reduced: boolean,
) {
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [said, setSaid] = useState("");

  useCampaignSignal(campaignId, "rest", (data) => {
    const signal = readRestSignal(data);
    if (signal?.characterId !== characterId) return;
    const scene = restSceneOf(signal.scene);
    setPlaying((p) => ({ run: (p?.run ?? 0) + 1, kind: signal.kind, scene }));
    setSaid(`${signal.kind === "long" ? "Long" : "Short"} rest, ${scene.says}.`);
  });

  useEffect(() => {
    if (!playing) return;
    const end = setTimeout(
      () => {
        setPlaying(null);
      },
      restMs(playing.kind, reduced),
    );
    return () => {
      clearTimeout(end);
    };
  }, [playing, reduced]);

  const skip = () => {
    setPlaying(null);
  };
  return { playing, said, skip };
}
