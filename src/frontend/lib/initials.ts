/** "Isolde Brightwater" → "IB": up to two initials, for avatar fallbacks. */
export function initialsOf(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}
