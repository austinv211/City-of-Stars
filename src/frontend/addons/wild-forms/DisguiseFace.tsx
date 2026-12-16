import { VenetianMask } from "lucide-react";
import type { PortraitSize } from "@/addons/sdk";

const TEXT: Record<PortraitSize, string> = { sheet: "text-4xl", card: "text-base", avatar: "text-xs" };

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

/**
 * A disguised character's portrait (decision 0070): the disguise's picture,
 * or its initials, with a mask badge so nobody mistakes it for the real one.
 */
export function DisguiseFace({
  name,
  art,
  size,
  round,
}: {
  name: string;
  art?: string;
  size: PortraitSize;
  round: boolean;
}) {
  const box = `absolute inset-0 h-full w-full border-2${round ? " rounded-full" : ""}`;
  const frame = { borderColor: "oklch(0.55 0.08 200)", background: "oklch(0.28 0.04 200)" };
  return (
    <>
      {art ? (
        <img src={art} alt={`Disguised as ${name}`} className={`${box} object-cover`} style={frame} />
      ) : (
        <span
          role="img"
          aria-label={`Disguised as ${name}`}
          className={`${box} flex items-center justify-center font-semibold ${TEXT[size]}`}
          style={frame}
        >
          {initials(name)}
        </span>
      )}
      <span
        aria-hidden="true"
        data-disguise
        className="absolute bottom-0 right-0 flex h-[34%] w-[34%] items-center justify-center rounded-full border-2 border-background"
        style={{ background: "oklch(0.55 0.08 200)" }}
      >
        <VenetianMask className="h-3/5 w-3/5" style={{ color: "oklch(0.95 0.02 200)" }} />
      </span>
    </>
  );
}
