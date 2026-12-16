import { useId } from "react";
import { Flame } from "lucide-react";
import { Button, useCharacterAddOnData, uploadCharacterImage } from "@/addons/sdk";
import { CRIMSON, FRENZY_RULE, meta, NO_ART, type FrenzyArtData } from "./meta";

/** The sheet's frenzy banner (R4, decision 0076). */
export function FrenzyBanner() {
  return (
    <div
      role="status"
      aria-label="Frenzied"
      className="flex gap-3 border p-3"
      style={{ borderColor: CRIMSON, background: "oklch(0.22 0.07 25)" }}
    >
      <Flame
        aria-hidden="true"
        className="size-5 shrink-0"
        style={{ color: CRIMSON }}
      />
      <div className="flex flex-col gap-1">
        <strong>Frenzied</strong>
        <span className="text-sm">{FRENZY_RULE}</span>
      </div>
    </div>
  );
}

/** The DM ends a frenzy, or calls for a frenzy save at any time (R3, R4). */
export function DmFrenzy({
  frenzied,
  busy,
  onEnd,
  onCall,
}: {
  frenzied: boolean;
  busy: boolean;
  onEnd: () => void;
  onCall: () => void;
}) {
  return frenzied ? (
    <Button variant="outline" className="h-11" disabled={busy} onClick={onEnd}>
      End the frenzy
    </Button>
  ) : (
    <Button variant="outline" className="h-11" disabled={busy} onClick={onCall}>
      Call for a frenzy check
    </Button>
  );
}

/**
 * The picture a frenzied character shows (R9, decision 0080); without one,
 * their own portrait in crimson.
 */
export function FrenzyArt({
  characterId,
  onProblem,
}: {
  characterId: string;
  onProblem: (message: string) => void;
}) {
  const inputId = useId();
  const { data, save } = useCharacterAddOnData<FrenzyArtData>(
    meta,
    characterId,
    NO_ART,
  );

  async function pick(file: File | null) {
    try {
      const art = file ? await uploadCharacterImage(characterId, "frenzy", file) : null;
      await save({ art });
    } catch (e) {
      onProblem(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span
        className="flex size-12 shrink-0 items-center justify-center overflow-hidden border"
        style={{ borderColor: CRIMSON, background: "oklch(0.22 0.07 25)" }}
      >
        {data.art ? (
          <img src={data.art} alt="" className="h-full w-full object-cover" />
        ) : (
          <Flame aria-hidden="true" className="size-6" style={{ color: CRIMSON }} />
        )}
      </span>
      <span className="min-w-0 flex-1 text-sm">
        <span className="block font-medium">Frenzy portrait</span>
        <span className="block text-muted-foreground">
          {data.art ? "Your picture" : "Your portrait in crimson"}
        </span>
      </span>
      <label
        htmlFor={inputId}
        className="inline-flex h-11 cursor-pointer items-center border border-input px-3 text-sm font-medium focus-within:ring-2 focus-within:ring-ring hover:bg-accent"
      >
        Set picture
        <input
          id={inputId}
          type="file"
          aria-label="Set frenzy portrait"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void pick(file);
          }}
        />
      </label>
      {data.art && (
        <Button
          variant="ghost"
          className="h-11"
          aria-label="Remove the frenzy portrait"
          onClick={() => void pick(null)}
        >
          Remove
        </Button>
      )}
    </div>
  );
}
