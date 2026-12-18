import type { Trigger } from "@/core/lib/mechanics";

/** Looks up display names; an unknown id gets a placeholder. */
export interface SentenceNames {
  meter: (id: string | null) => string;
  ability: (id: string | null) => string;
}

/** One piece of the sentence; `part` marks the ones the DM taps to change. */
export interface SentencePart {
  text: string;
  part?: "event" | "effect" | "target";
}

function eventText(t: Trigger, n: SentenceNames): string {
  switch (t.event_kind) {
    case "ability_used":
      return `${t.event_ability_id ? n.ability(t.event_ability_id) : "any ability"} is used,`;
    case "meter_reaches":
      return `${n.meter(t.event_meter_id)} reaches ${String(t.event_value ?? 0)},`;
    case "short_rest":
      return "a short rest ends,";
    case "turn_started":
      return t.event_meter_id
        ? `their turn starts with ${n.meter(t.event_meter_id)} at ${String(t.event_value ?? 0)} or more,`
        : "their turn starts,";
    case "encounter_ended":
      return t.event_condition === "wild_shape"
        ? "an encounter ends with them in Wild Shape,"
        : "an encounter ends,";
    default:
      return "a long rest ends,";
  }
}

function targetText(t: Trigger, n: SentenceNames): string {
  const meter = n.meter(t.target_meter_id);
  if (t.target === "party") return meter;
  if (t.target === "all") return `every character's ${meter}`;
  return `their ${meter}`;
}

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * A trigger read back as "When <event>, <effect> <target>." (R5), split
 * into the parts the editor lets the DM tap.
 */
export function triggerSentence(t: Trigger, n: SentenceNames): SentencePart[] {
  const parts: SentencePart[] = [
    { text: "When" },
    { text: eventText(t, n), part: "event" },
  ];
  const target: SentencePart = { text: targetText(t, n), part: "target" };
  switch (t.effect) {
    case "notify":
      parts.push(
        { text: "tell the DM", part: "effect" },
        {
          text: `"${t.message ?? ""}"`,
          part: "target",
        },
      );
      break;
    case "request_save":
      parts.push(
        {
          text: `ask for a DC ${String(t.save_dc ?? 10)} ${capital(t.save_ability ?? "")} save;`,
          part: "effect",
        },
        {
          text: `if it fails, set ${targetText(t, n)} to ${t.amount ?? "1"}`,
          part: "target",
        },
      );
      break;
    case "reset_min":
    case "reset_max":
      parts.push({ text: "reset", part: "effect" }, target, {
        text: t.effect === "reset_min" ? "to its minimum" : "to its maximum",
      });
      break;
    default:
      parts.push(
        {
          text: `${t.effect === "add" ? "add" : "subtract"} ${t.amount ?? "1"}`,
          part: "effect",
        },
        { text: t.effect === "add" ? "to" : "from" },
        target,
      );
  }
  const last = parts[parts.length - 1];
  // A message already ending in . ! or ? closes the sentence itself.
  if (!/[.!?]"$/.test(last.text)) last.text += ".";
  return parts;
}
