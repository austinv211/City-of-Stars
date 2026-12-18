import { EditableNumber } from "./EditableNumber";

const LABEL = "text-center text-[10px] uppercase tracking-wide text-muted-foreground";
const TEMP_COLUMN = "ml-1 w-14 border-l border-border/40 pl-3";

/** Current / Max and Temp, labels above values in fixed columns so they line up. */
export function HpValues({
  current,
  max,
  temp,
  suggestedMax,
  canEdit,
  onSave,
}: {
  current: number;
  max: number;
  temp: number;
  suggestedMax: number;
  canEdit: boolean;
  onSave: (field: "hp_current" | "hp_max" | "hp_temp", value: number) => void;
}) {
  const hint = canEdit ? `Suggested: ${String(suggestedMax)}` : undefined;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-3">
        <p className={`w-16 ${LABEL}`}>Current</p>
        <span className="w-5" />
        <p className={`w-16 ${LABEL}`} title={hint}>
          Max
        </p>
        <p className={`${TEMP_COLUMN} ${LABEL}`}>Temp</p>
      </div>
      <div className="flex items-end gap-3">
        <div className="w-16 text-center">
          <EditableNumber
            label="Current HP"
            value={current}
            canEdit={canEdit}
            onSave={(v) => onSave("hp_current", v)}
            className="text-4xl font-black"
            inputClassName="h-9 w-16 text-xl"
          />
        </div>
        <span className="w-5 text-center text-2xl font-light leading-none text-muted-foreground">
          /
        </span>
        <div className="w-16 text-center" title={hint}>
          <EditableNumber
            label="Max HP"
            value={max}
            canEdit={canEdit}
            onSave={(v) => onSave("hp_max", v)}
            className="text-2xl font-bold"
            inputClassName="h-9 w-16 text-xl"
          />
        </div>
        <div className={`${TEMP_COLUMN} text-center`}>
          <EditableNumber
            label="Temporary HP"
            value={temp}
            shown={temp > 0 ? `+${String(temp)}` : "—"}
            canEdit={canEdit}
            onSave={(v) => onSave("hp_temp", v)}
            className="text-xl font-bold text-primary"
            inputClassName="h-8 w-14 text-base"
          />
        </div>
      </div>
    </div>
  );
}
