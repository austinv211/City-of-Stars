import { useState } from "react";
import { Button } from "@/core/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/components/ui/dialog";

/** Confirms deleting a campaign and everything in it. */
export function DeleteCampaignDialog({
  name,
  onCancel,
  onConfirm,
}: {
  name: string | null;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  return (
    <Dialog
      open={name !== null}
      onOpenChange={(o) => {
        if (!o) onCancel();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Delete campaign?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{name}</span> and all its
          characters, encounters, and session notes will be permanently deleted. This
          cannot be undone.
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={() => void onConfirm()}>
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Confirms levelling every active character up by one. */
export function LevelUpPartyDialog({
  open,
  onOpenChange,
  level,
  count,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  level: number;
  count: number;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const next = String(level + 1);
  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Level Up Party</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Level up all active characters from <strong>Level {level}</strong> to{" "}
          <strong>Level {next}</strong>?
        </p>
        <p className="text-xs text-muted-foreground">
          This will update all {count} active character{count !== 1 ? "s" : ""}{" "}
          simultaneously.
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={() => void confirm()} disabled={busy}>
            {busy ? "Leveling up…" : `Level Up to ${next}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
