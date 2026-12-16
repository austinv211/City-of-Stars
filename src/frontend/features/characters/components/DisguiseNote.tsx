import { VenetianMask } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Transformation } from "../types/character.types";

/**
 * "Disguised as Old Wen" under a disguised character's real name: the party
 * knows who it is (decision 0070).
 */
export function DisguiseNote({
  transformation,
  className,
}: {
  transformation: Transformation | null;
  className?: string;
}) {
  if (transformation?.kind !== "disguise") return null;
  return (
    <p className={cn("flex items-center gap-1.5 text-primary", className)}>
      <VenetianMask aria-hidden className="h-4 w-4 shrink-0" />
      <span className="truncate">Disguised as {transformation.form}</span>
    </p>
  );
}
