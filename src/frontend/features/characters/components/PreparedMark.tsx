interface Props {
  name: string;
  prepared: boolean;
  /** Kept prepared by a feat, species or feature; the player can't unprepare it. */
  always: boolean;
  /** Edit mode: the mark becomes a toggle. */
  canToggle: boolean;
  onToggle: () => void;
}

// 44px to tap on a phone; the dot itself stays small. Read-only marks in edit
// mode take the same box so names line up.
const TAP_BOX =
  "-my-3 -ml-3 flex h-11 w-11 shrink-0 items-center justify-center sm:-my-1 sm:-ml-1 sm:h-6 sm:w-6";

const dot = (filled: boolean) =>
  `block h-3 w-3 rounded-full border transition-colors ${
    filled ? "border-primary bg-primary" : "border-muted-foreground"
  }`;

/**
 * Whether a level 1+ spell is prepared, always visible so a Wizard can tell
 * their prepared spells from the rest of the spellbook (decision 0010).
 */
export function PreparedMark({ name, prepared, always, canToggle, onToggle }: Props) {
  const label = always ? "Always prepared" : prepared ? "Prepared" : "Not prepared";
  if (always || !canToggle)
    return (
      <span className={canToggle ? TAP_BOX : "mt-1 shrink-0"} title={label}>
        <span aria-hidden className={dot(always || prepared)} />
        {/* The row's "Always prepared" badge already says it. */}
        {!always && <span className="sr-only">{label}</span>}
      </span>
    );
  return (
    <button
      type="button"
      role="switch"
      aria-checked={prepared}
      aria-label={`Prepared: ${name}`}
      title={prepared ? "Prepared, tap to unprepare" : "Not prepared, tap to prepare"}
      onClick={onToggle}
      className={TAP_BOX}
    >
      <span className={dot(prepared)} />
    </button>
  );
}
