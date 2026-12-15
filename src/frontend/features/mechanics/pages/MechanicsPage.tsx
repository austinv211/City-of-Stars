import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/core/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/components/ui/dialog";
import { MeterSegments } from "@/core/components/MeterSegments";
import { useCampaign } from "@/core/context/CampaignContext";
import { useCharacterNames } from "@/core/hooks/useCharacterNames";
import {
  SLOT_LABELS,
  type Ability,
  type Meter,
  type MeterColor,
  type Slot,
  type Trigger,
} from "@/core/lib/mechanics";
import { useMechanicsEditor, type MechanicKind } from "../hooks/useMechanicsEditor";
import { MechanicRow } from "../components/MechanicRow";
import { MechanicsEmpty } from "../components/MechanicsEmpty";
import { CampaignLog } from "../components/CampaignLog";
import { useCampaignLog } from "../hooks/useCampaignLog";
import { MeterDialog } from "../components/MeterDialog";
import { AbilityDialog } from "../components/AbilityDialog";
import { TriggerEditor } from "../components/TriggerEditor";
import { triggerSentence } from "../lib/triggerSentence";
import { newTrigger } from "../lib/triggerDraft";
import { useAddOnRegistry, useCurrentAddOns } from "@/core/addons/addOnsState";

type Editing =
  | { kind: "meter"; item?: Meter }
  | { kind: "ability"; item?: Ability }
  | { kind: "trigger"; item: Trigger };

interface Deleting {
  kind: MechanicKind;
  id: string;
  name: string;
}

const WHO_LABEL = { dm: "DM only", approval: "DM approves", player: "Player" } as const;

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action: () => void;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Button variant="outline" size="sm" className="min-h-11" onClick={action}>
          <Plus className="mr-1 size-4" />
          New
        </Button>
      </div>
      <ul>{children}</ul>
    </section>
  );
}

function DeleteDialog({
  target,
  onClose,
  onConfirm,
}: {
  target: Deleting | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={target !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Delete {target?.name}?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          {target?.kind === "meter"
            ? "Every value it holds and the triggers that use it go too. To hide it for now, turn it off instead."
            : "This can't be undone. To hide it for now, turn it off instead."}
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditDialogs({
  editing,
  ed,
  characters,
  onDone,
}: {
  editing: Editing;
  ed: ReturnType<typeof useMechanicsEditor>;
  characters: { id: string; name: string }[];
  onDone: () => void;
}) {
  return (
    <>
      {editing.kind === "meter" && (
        <MeterDialog
          open
          onOpenChange={(o) => !o && onDone()}
          meter={editing.item}
          onSave={async (f) => {
            await ed.save("meter", f, editing.item?.id);
            onDone();
          }}
        />
      )}
      {editing.kind === "ability" && (
        <AbilityDialog
          open
          onOpenChange={(o) => !o && onDone()}
          ability={editing.item}
          meters={ed.meters}
          characters={characters}
          onSave={async (f) => {
            await ed.save("ability", f, editing.item?.id);
            onDone();
          }}
        />
      )}
      {editing.kind === "trigger" && (
        <TriggerEditor
          open
          onOpenChange={(o) => !o && onDone()}
          trigger={editing.item}
          meters={ed.meters}
          abilities={ed.abilities}
          onSave={async (f) => {
            await ed.save("trigger", f, editing.item.id || undefined);
            onDone();
          }}
        />
      )}
    </>
  );
}

function PageTitle() {
  return (
    <div>
      <h1 className="text-2xl font-bold">Mechanics</h1>
      <p className="text-sm text-muted-foreground">
        This campaign's meters, abilities and the triggers between them. Players see
        what's on.
      </p>
    </div>
  );
}

/** The DM's Mechanics page (R1): the campaign's meters, abilities and triggers. */
export default function MechanicsPage() {
  const { campaign } = useCampaign();
  if (!campaign) {
    return (
      <p className="px-6 py-8 text-muted-foreground">
        Choose a campaign to build its mechanics.
      </p>
    );
  }
  return <MechanicsEditor campaignId={campaign.id} />;
}

function MechanicsEditor({ campaignId }: { campaignId: string }) {
  const ed = useMechanicsEditor(campaignId);
  const log = useCampaignLog(campaignId, ed.values);
  const names = useCharacterNames(campaignId, true);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<Deleting | null>(null);
  const characters = Object.entries(names).map(([id, name]) => ({ id, name }));
  const meterName = (id: string | null) =>
    ed.meters.find((m) => m.id === id)?.name ?? "a meter";
  const sentence = (t: Trigger) =>
    triggerSentence(t, {
      meter: meterName,
      ability: (id) => ed.abilities.find((a) => a.id === id)?.name ?? "an ability",
    })
      .map((p) => p.text)
      .join(" ");
  const run = (p: Promise<void>) =>
    void p.catch(() => toast.error("That didn't save. Try again."));
  const done = () => setEditing(null);
  const registry = useAddOnRegistry();
  const addOns = useCurrentAddOns();
  const addOnName = (id: string) =>
    registry.find((e) => e.listing.id === id)?.listing.name;
  const addOnOn = (id: string) =>
    addOns.rows.some((r) => r.addon_id === id && r.enabled);
  const row = (
    kind: MechanicKind,
    id: string,
    name: string,
    enabled: boolean,
    i: number,
    count: number,
    addonId: string | null,
  ) => ({
    title: name,
    owner: addonId ? (addOnName(addonId) ?? addonId) : undefined,
    locked: addonId ? addOnOn(addonId) : false,
    enabled,
    first: i === 0,
    last: i === count - 1,
    onToggle: () => run(ed.setEnabled(kind, id, !enabled)),
    onMove: (dir: -1 | 1) => run(ed.move(kind, i, dir)),
    onDelete: () => setDeleting({ kind, id, name }),
  });
  const empty =
    !ed.loading && ed.meters.length + ed.abilities.length + ed.triggers.length === 0;

  return (
    <div className="space-y-8 px-4 py-8 sm:px-6">
      <PageTitle />
      {empty && (
        <MechanicsEmpty
          onExample={ed.addExample}
          onNewMeter={() => setEditing({ kind: "meter" })}
        />
      )}
      {!empty && (
        <>
          <Section title="Meters" action={() => setEditing({ kind: "meter" })}>
            {ed.meters.map((m, i) => (
              <MechanicRow
                key={m.id}
                {...row(
                  "meter",
                  m.id,
                  m.name,
                  m.enabled,
                  i,
                  ed.meters.length,
                  m.addon_id,
                )}
                detail={`${m.scope === "party" ? "Party" : "Each character"} · ${String(m.min_value)}–${String(m.max_value)} · starts at ${String(m.start_value)}`}
                onEdit={() => setEditing({ kind: "meter", item: m })}
              >
                <MeterSegments
                  label={m.name}
                  value={m.start_value}
                  min={m.min_value}
                  max={m.max_value}
                  color={m.color as MeterColor}
                />
              </MechanicRow>
            ))}
          </Section>
          <Section title="Abilities" action={() => setEditing({ kind: "ability" })}>
            {ed.abilities.map((a, i) => (
              <MechanicRow
                key={a.id}
                {...row(
                  "ability",
                  a.id,
                  a.name,
                  a.enabled,
                  i,
                  ed.abilities.length,
                  a.addon_id,
                )}
                detail={[
                  a.cost_meter_id && a.cost_amount > 0
                    ? `+${String(a.cost_amount)} ${meterName(a.cost_meter_id)}`
                    : "No cost",
                  WHO_LABEL[a.who as keyof typeof WHO_LABEL],
                  a.slot ? SLOT_LABELS[a.slot as Slot] : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                onEdit={() => setEditing({ kind: "ability", item: a })}
              />
            ))}
          </Section>
          <Section
            title="Triggers"
            action={() =>
              setEditing({
                kind: "trigger",
                item: newTrigger(campaignId, ed.meters.at(0)?.id ?? null),
              })
            }
          >
            {ed.triggers.map((t, i) => (
              <MechanicRow
                key={t.id}
                {...row(
                  "trigger",
                  t.id,
                  sentence(t),
                  t.enabled,
                  i,
                  ed.triggers.length,
                  t.addon_id,
                )}
                onEdit={() => setEditing({ kind: "trigger", item: t })}
              />
            ))}
          </Section>
          <CampaignLog entries={log} />
        </>
      )}

      {editing && (
        <EditDialogs editing={editing} ed={ed} characters={characters} onDone={done} />
      )}
      <DeleteDialog
        target={deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) run(ed.remove(deleting.kind, deleting.id));
          setDeleting(null);
        }}
      />
    </div>
  );
}
