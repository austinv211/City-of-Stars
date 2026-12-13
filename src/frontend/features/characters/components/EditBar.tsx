import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Pencil } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { SheetChoices } from "../hooks/useSheetChoices";
import { capitalize } from "../lib/grantLabels";

/**
 * While editing, a bar pinned to the screen with the unsaved picks, their
 * preview, Save, Discard and Done Editing (decision 0017, R4, R10). On
 * phones it sits at the bottom, on desktop at the top. Outside edit mode it
 * holds the owner's Edit Character button (decision 0024).
 */
export function EditBar({
  sheet,
  onDone,
  editing,
  placement,
  onEdit,
}: {
  sheet: SheetChoices | null;
  onDone: () => void;
  /** Starts editing; given when the bar sits there for the owner to start. */
  onEdit?: () => void;
  /** Outside edit mode the bar only carries picks made in the prompt. */
  editing: boolean;
  placement: "top" | "bottom";
}) {
  const [showPreview, setShowPreview] = useState(false);
  const unsaved = sheet?.unsaved ?? 0;
  return (
    <div
      role="region"
      aria-label="Editing"
      className={cn(
        "sticky z-30 -mx-4 border-primary/40 bg-card/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6",
        placement === "top"
          ? "top-0 mb-4 hidden border-b md:block"
          : "bottom-0 mt-4 border-t md:hidden",
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-sm" aria-live="polite">
          {statusText(unsaved, editing)}
        </p>
        {unsaved > 0 && sheet && (
          <SaveButtons
            sheet={sheet}
            showPreview={showPreview}
            onTogglePreview={() => setShowPreview(!showPreview)}
          />
        )}
        {editing ? (
          <Button
            variant={unsaved > 0 ? "outline" : "default"}
            size="sm"
            className="h-11 gap-1.5"
            aria-label="Done Editing"
            onClick={onDone}
          >
            <Check className="h-4 w-4" aria-hidden />
            Done<span className="sr-only sm:not-sr-only"> Editing</span>
          </Button>
        ) : (
          onEdit &&
          unsaved === 0 && (
            <Button
              variant="outline"
              size="sm"
              className="h-11 gap-1.5"
              onClick={onEdit}
            >
              <Pencil className="h-4 w-4" />
              Edit Character
            </Button>
          )
        )}
      </div>
      {showPreview && sheet && <Preview sheet={sheet} />}
      {sheet?.error && (
        <p role="alert" className="mt-1 text-sm text-destructive">
          {sheet.error}
        </p>
      )}
    </div>
  );
}

function statusText(unsaved: number, editing: boolean): string {
  if (unsaved > 0) return `${String(unsaved)} unsaved pick${unsaved === 1 ? "" : "s"}`;
  return editing ? "Editing · picks saved" : "Your sheet";
}

function SaveButtons({
  sheet,
  showPreview,
  onTogglePreview,
}: {
  sheet: SheetChoices;
  showPreview: boolean;
  onTogglePreview: () => void;
}) {
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="h-11"
        aria-expanded={showPreview}
        onClick={onTogglePreview}
      >
        {showPreview ? (
          <ChevronUp className="h-4 w-4" />
        ) : (
          <ChevronDown className="h-4 w-4" />
        )}
        {/* Icon-only on phones so the bar fits one line (decision 0024). */}
        <span className="sr-only sm:not-sr-only">Changes</span>
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="h-11"
        disabled={sheet.busy}
        onClick={sheet.discard}
      >
        Discard
      </Button>
      <Button
        size="sm"
        className="h-11"
        disabled={sheet.busy}
        onClick={() => void sheet.save()}
      >
        {sheet.busy ? "Saving…" : "Save"}
      </Button>
    </>
  );
}

function Preview({ sheet }: { sheet: SheetChoices }) {
  const lines = sheet.preview;
  return (
    <>
      <ChangeLines lines={lines} />
      <KeepValues sheet={sheet} />
    </>
  );
}

function ChangeLines({ lines }: { lines: string[] }) {
  return (
    <ul
      className="mt-2 max-h-48 space-y-0.5 overflow-y-auto text-sm"
      aria-label="What saving changes"
    >
      {lines.length === 0 ? (
        <li className="text-muted-foreground">Nothing on the sheet changes.</li>
      ) : (
        lines.map((line) => <li key={line}>{line}</li>)
      )}
    </ul>
  );
}

/**
 * List values the change takes off. The player may have added one by hand
 * as well, so each can be kept (decision 0022).
 */
function KeepValues({ sheet }: { sheet: SheetChoices }) {
  if (sheet.removals.length === 0) return null;
  return (
    <fieldset className="mt-2 border-t pt-2 text-sm">
      <legend className="text-xs text-muted-foreground">
        Added any of these yourself? Keep them:
      </legend>
      {sheet.removals.map(({ kept, ...r }) => {
        const id = `keep-${r.key}`;
        const name = `${r.label}: ${capitalize(r.value)}`;
        return (
          <label key={r.key} htmlFor={id} className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              id={id}
              className="h-4 w-4 accent-primary"
              aria-label={`Keep ${name}`}
              checked={kept}
              onChange={() => sheet.toggleKeep(r)}
            />
            {name}
          </label>
        );
      })}
    </fieldset>
  );
}

/** "You have unsaved picks": save them, drop them, or stay (decision 0017). */
export function UnsavedDialog({
  open,
  sheet,
  onStay,
  onLeave,
}: {
  open: boolean;
  sheet: SheetChoices | null;
  onStay: () => void;
  onLeave: () => void;
}) {
  const unsaved = sheet?.unsaved ?? 0;
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onStay()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Unsaved picks</DialogTitle>
          <DialogDescription>
            {`You have ${String(unsaved)} unsaved pick${unsaved === 1 ? "" : "s"}. Save them before you go?`}
          </DialogDescription>
        </DialogHeader>
        {sheet && <Preview sheet={sheet} />}
        <DialogFooter className="gap-2">
          <Button variant="ghost" className="h-11" onClick={onStay}>
            Keep editing
          </Button>
          <Button
            variant="outline"
            className="h-11"
            onClick={() => {
              sheet?.discard();
              onLeave();
            }}
          >
            Discard
          </Button>
          <Button
            className="h-11"
            disabled={sheet?.busy}
            onClick={() =>
              void sheet?.save().then((saved) => {
                if (saved) onLeave();
              })
            }
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
