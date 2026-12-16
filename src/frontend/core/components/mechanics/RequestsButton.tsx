import { useState } from "react";
import { Inbox } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/core/components/ui/responsive-dialog";
import { useCampaign } from "@/core/context/CampaignContext";
import { useCharacterNames } from "@/core/hooks/useCharacterNames";
import { useMechanics } from "@/core/hooks/useMechanics";
import { useRuleset } from "@/features/characters/hooks/useRuleset";
import { formLabel } from "@/lib/ruleset/wildShape";
import { answerAbilityRequest, dismissNotice } from "@/core/lib/mechanicsApi";
import { cn } from "@/lib/utils";
import { RequestsList, type RequestNames } from "./RequestsList";
import { NoticeRollDialog } from "../rolls/NoticeRollDialog";
import type { Notice } from "@/core/lib/mechanics";
import { WaitingRolls } from "../rolls/WaitingRolls";
import { useWaitingRolls } from "@/core/hooks/useWaitingRolls";
import { useAddOnNotices } from "@/core/hooks/useAddOnNotices";
import { useAddOnRegistry } from "@/core/addons/addOnsState";
import { AddOnNotices } from "../addons/AddOnNotices";

/**
 * The list with form names from the ruleset, which is loaded only once the
 * dialog opens (decision 0060).
 */
function RequestsWithForms(
  p: Omit<Parameters<typeof RequestsList>[0], "names"> & { names: RequestNames },
) {
  const { ruleset } = useRuleset();
  return (
    <RequestsList
      {...p}
      names={{ ...p.names, form: (key) => formLabel(ruleset, key) }}
    />
  );
}

/**
 * The request badge (R7): on every page, the count of what waits on the DM
 * (ability requests and trigger notices), or on a player (their own
 * requests, the rolls the DM asked them for (R21) and add-on switches,
 * decision 0052). Hidden when nothing waits.
 */
export function RequestsButton({ className }: { className?: string }) {
  const { campaign, isDM } = useCampaign();
  const m = useMechanics(campaign?.id);
  const [open, setOpen] = useState(false);
  const [rollFor, setRollFor] = useState<Notice | null>(null);
  const names = useCharacterNames(campaign?.id, open);
  const rolls = useWaitingRolls();
  const addOns = useAddOnNotices(isDM ? undefined : campaign?.id);
  const registry = useAddOnRegistry();
  const others = rolls.length + addOns.notices.length;
  const count = m.requests.length + m.notices.length + others;
  if (count === 0 && !open) return null;

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className={cn("relative size-11", className)}
        aria-label={`Requests: ${String(count)} waiting`}
        onClick={() => setOpen(true)}
      >
        <Inbox className="size-5" />
        <span
          aria-hidden="true"
          className="absolute right-1 top-1 grid min-w-5 place-items-center bg-secondary px-1 text-xs font-bold text-secondary-foreground"
        >
          {count}
        </span>
      </Button>
      <ResponsiveDialog open={open} onOpenChange={setOpen}>
        <ResponsiveDialogContent>
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>Requests</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          <ResponsiveDialogBody className="space-y-4">
            <AddOnNotices
              notices={addOns.notices}
              listings={registry.map((e) => e.listing)}
              onDismiss={() => void addOns.dismiss()}
            />
            {rolls.length > 0 && (
              <WaitingRolls rolls={rolls} onPick={() => setOpen(false)} />
            )}
            {(others === 0 || m.requests.length + m.notices.length > 0) && (
              <RequestsWithForms
                isDM={isDM}
                requests={m.requests}
                notices={m.notices}
                names={{
                  ability: (id) =>
                    m.abilities.find((a) => a.id === id)?.name ?? "an ability",
                  character: (id) => (id ? names[id] : undefined) ?? "A character",
                }}
                onAnswer={async (id, approve) => {
                  await answerAbilityRequest(id, approve);
                }}
                onDismiss={(id) => void dismissNotice(id)}
                onRequestRoll={isDM && campaign ? setRollFor : undefined}
              />
            )}
          </ResponsiveDialogBody>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
      {campaign && rollFor && (
        <NoticeRollDialog
          key={rollFor.id}
          campaignId={campaign.id}
          notice={rollFor}
          onDone={() => setRollFor(null)}
        />
      )}
    </>
  );
}
