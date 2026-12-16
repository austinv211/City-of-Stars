import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { AddOnListing } from "@/core/addons/contract";
import { Button } from "@/core/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/core/components/ui/sheet";
import { useBreakpoint } from "@/core/hooks/useBreakpoint";
import { enterFrom, enterTo, transitions } from "@/core/lib/motion";

/**
 * An add-on's full card (R3): a side panel on desktop, a bottom sheet on
 * phones (demo pick). `onToggle` makes it the DM's; `children` carries the
 * settings slot or a paused message.
 */
export function AddOnDetail({
  listing,
  on,
  busy,
  onToggle,
  onClose,
  children,
}: {
  listing: AddOnListing | null;
  on: boolean;
  busy?: boolean;
  onToggle?: () => void;
  onClose: () => void;
  children?: ReactNode;
}) {
  const { isPhone } = useBreakpoint();
  const reduce = useReducedMotion();
  return (
    <Sheet open={!!listing} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={isPhone ? "bottom" : "right"}
        className={
          isPhone
            ? "max-h-[85dvh] gap-0 overflow-y-auto p-0"
            : "w-full gap-0 overflow-y-auto p-0 sm:max-w-md"
        }
      >
        {listing && (
          <motion.div
            initial={reduce ? { opacity: 0 } : enterFrom}
            animate={enterTo}
            transition={reduce ? transitions.reduced : transitions.enter}
          >
            <listing.Art />
            <div className="space-y-4 p-6">
              <SheetTitle
                data-font="epic"
                className="bg-none text-2xl font-semibold leading-tight text-foreground"
              >
                {listing.name}
              </SheetTitle>
              <SheetDescription className="text-base leading-relaxed text-foreground">
                {listing.description}
              </SheetDescription>
              <h3 className="text-xs uppercase tracking-[0.08em] text-muted-foreground">
                What it adds
              </h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {listing.adds.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
              {listing.status === "coming-soon" ? (
                <p className="text-sm text-secondary">
                  Coming soon. You'll be able to switch it on in a later update.
                </p>
              ) : (
                onToggle && (
                  <Button className="min-h-11" disabled={busy} onClick={onToggle}>
                    {on ? "Switch off" : "Switch on"}
                  </Button>
                )
              )}
              {children}
            </div>
          </motion.div>
        )}
      </SheetContent>
    </Sheet>
  );
}
