import type { AddOnListing } from "@/core/addons/contract";
import { cn } from "@/lib/utils";
import { AddOnSwitch, ComingSoon } from "./AddOnSwitch";

/**
 * A gallery card (R3; demo pick A, art tiles). With `onToggle` it's the
 * DM's card and carries the switch; without, it's read-only (R6).
 */
export function AddOnCard({
  listing,
  on,
  busy,
  onOpen,
  onToggle,
}: {
  listing: AddOnListing;
  on: boolean;
  busy?: boolean;
  onOpen: () => void;
  onToggle?: () => void;
}) {
  const { Art } = listing;
  const soon = listing.status === "coming-soon";
  return (
    <article
      aria-label={listing.name}
      className={cn(
        "flex flex-col border bg-card",
        on ? "border-primary" : "border-border",
      )}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-hidden="true"
        tabIndex={-1}
        className="block"
      >
        <Art />
      </button>
      <div className="flex grow flex-col gap-2.5 p-4">
        <h2 data-font="epic" className="text-xl font-semibold">
          {listing.name}
        </h2>
        <p className="text-sm text-muted-foreground">{listing.tagline}</p>
        <ul className="flex flex-wrap gap-1.5">
          {listing.adds.map((a) => (
            <li key={a} className="bg-muted px-2 py-0.5 text-xs">
              {a}
            </li>
          ))}
        </ul>
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onOpen}
            className="min-h-11 text-sm text-primary hover:underline"
          >
            Details
          </button>
          {soon ? (
            <ComingSoon />
          ) : onToggle ? (
            <AddOnSwitch name={listing.name} on={on} busy={busy} onToggle={onToggle} />
          ) : (
            on && <span className="text-sm text-primary">On</span>
          )}
        </div>
      </div>
    </article>
  );
}
