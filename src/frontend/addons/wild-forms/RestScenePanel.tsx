import { useId } from "react";
import type { SlotProps } from "@/addons/sdk";
import type { FormArtData } from "./meta";
import { REST_SCENES, restSceneOf } from "./restScenes";

type Props = SlotProps["sheetPanel"] & {
  data: FormArtData;
  save: (next: FormArtData) => Promise<void>;
};

/**
 * The scene this character rests in (R8, decision 0065). Any character can
 * pick any; until they do, it's the campfire.
 */
export function RestScenePanel({ canEdit, data, save }: Props) {
  const headingId = useId();
  const picked = restSceneOf(data.restScene).id;
  return (
    <section aria-labelledby={headingId} className="space-y-2 border border-border p-3">
      <h3
        id={headingId}
        className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
      >
        Rest scene
      </h3>
      <div role="group" aria-labelledby={headingId} className="grid gap-1 sm:grid-cols-2">
        {REST_SCENES.map((scene) => {
          const on = scene.id === picked;
          const hue = String(scene.hue);
          return (
            <button
              key={scene.id}
              type="button"
              aria-pressed={on}
              aria-label={`${scene.name}: ${scene.line}`}
              disabled={!canEdit}
              onClick={() => void save({ ...data, restScene: scene.id })}
              className={`flex min-h-14 items-center gap-3 border px-2 py-2 text-left disabled:cursor-default ${
                on ? "border-primary bg-muted" : "border-transparent hover:bg-muted/50"
              }`}
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center border"
                style={{
                  background: `oklch(0.2 0.05 ${hue})`,
                  borderColor: `oklch(0.55 0.1 ${hue})`,
                }}
              >
                <scene.Icon
                  aria-hidden
                  className="h-5 w-5"
                  style={{ color: `oklch(0.85 0.12 ${hue})` }}
                />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{scene.name}</span>
                <span className="block text-xs text-muted-foreground">{scene.line}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
