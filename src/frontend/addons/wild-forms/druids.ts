/** Whether a character's class is Druid (decision 0087); the app has one class each. */
export function isDruid(className: string | null | undefined): boolean {
  return className?.trim().toLowerCase() === "druid";
}
