import { useState, type ReactNode } from "react";
import { HeartPulse } from "lucide-react";
import {
  Button,
  requestRoll,
  setAddOnMember,
  useAddOnMechanics,
  useCharacterBasics,
  useHitDiceRoll,
  useIsDM,
  type SlotProps,
} from "@/addons/sdk";
import { FeedButton, SiredVictims } from "./FeedControls";
import { DmFrenzy, FrenzyArt, FrenzyBanner } from "./FrenzyControls";
import { frenzyCheck } from "./frenzyCheck";
import { HungerDrops } from "./HungerDrops";
import { FRENZY, HEAL, HUNGER, HUNGER_MAX, hungerStatus, meta } from "./meta";

type Props = SlotProps["sheetTop"];
type Said = { text: string; problem: boolean } | null;

const signed = (n: number) => (n >= 0 ? `+ ${String(n)}` : `- ${String(-n)}`);

/** Runs one action at a time and keeps what it said, or what went wrong. */
function useRunner() {
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<Said>(null);
  async function run(work: () => Promise<string | null>) {
    setBusy(true);
    setSaid(null);
    try {
      const text = await work();
      if (text) setSaid({ text, problem: false });
    } catch (e) {
      setSaid({ text: e instanceof Error ? e.message : String(e), problem: true });
    } finally {
      setBusy(false);
    }
  }
  return {
    busy,
    said,
    run: (work: () => Promise<string | null>) => void run(work),
    problem: (text: string) => {
      setSaid({ text, problem: true });
    },
  };
}

/**
 * A vampire's Hunger, healing, frenzy and feeding on their sheet (plan
 * crimson-thirst-addon R1–R9). The DM turns and cures characters here; other players see
 * nothing on a character who isn't a vampire.
 */
export function HungerPanel(props: Props) {
  const isDM = useIsDM();
  const mech = useAddOnMechanics(props.campaignId, meta.id);
  if (!mech.meter(HUNGER)) return null;
  if (mech.appliesTo(HUNGER, props.characterId)) return <VampirePanel {...props} />;
  return isDM && props.canEdit ? <TurnPanel {...props} /> : null;
}

function TurnPanel({ campaignId, characterId }: Props) {
  const { busy, said, run } = useRunner();
  const turn = () =>
    run(async () => {
      await setAddOnMember(campaignId, meta.id, characterId, true);
      return null;
    });
  return (
    <Section>
      <Button
        variant="outline"
        className="h-11 self-start"
        disabled={busy}
        onClick={turn}
      >
        Turn into a vampire
      </Button>
      <SaidLine said={said} />
    </Section>
  );
}

/** What the vampire panel's buttons do, one at a time. */
function useVampireActions(campaignId: string, characterId: string, name: string) {
  const mech = useAddOnMechanics(campaignId, meta.id);
  const rollHitDice = useHitDiceRoll();
  const runner = useRunner();
  const { run } = runner;
  const frenzyMeter = mech.meter(FRENZY);
  const done = (work: () => Promise<unknown>, said: string | null = null) =>
    run(async () => {
      await work();
      return said;
    });
  return {
    ...runner,
    setHunger: (value: number) => done(() => mech.setValue(HUNGER, characterId, value)),
    /** One Hit Die + CON, at least 1, thrown on the dice roller (0078, 0088). */
    heal: (hitDie: number, conMod: number) =>
      run(async () => {
        const amount = await rollHitDice({
          campaignId,
          characterName: name,
          count: 1,
          hitDie,
          conMod,
          label: "Heal (Hunger)",
        });
        await mech.use(HEAL, characterId, { heal: amount });
        return `Healed ${String(amount)} HP.`;
      }),
    endFrenzy: () => done(() => mech.setValue(FRENZY, characterId, 0)),
    callFrenzyCheck: () => {
      if (!frenzyMeter) return;
      const key = `frenzy:call:${characterId}:${String(Date.now())}`;
      done(
        () =>
          requestRoll(frenzyCheck(campaignId, characterId, frenzyMeter.id, { key })),
        `Frenzy check sent to ${name}.`,
      );
    },
    cure: () => done(() => setAddOnMember(campaignId, meta.id, characterId, false)),
  };
}

function VampirePanel({ campaignId, characterId, canEdit }: Props) {
  const isDM = useIsDM();
  const mech = useAddOnMechanics(campaignId, meta.id);
  const basics = useCharacterBasics(characterId);
  const name = basics?.name ?? "this character";
  const act = useVampireActions(campaignId, characterId, name);
  const hunger = mech.value(HUNGER, characterId);
  const hasFrenzy = !!mech.meter(FRENZY);
  const frenzied = hasFrenzy && mech.value(FRENZY, characterId) > 0;

  return (
    <Section>
      {frenzied && <FrenzyBanner />}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <HungerDrops value={hunger} max={HUNGER_MAX} />
        <HungerReadout hunger={hunger} frenzied={frenzied} />
        {isDM && <DmHunger hunger={hunger} busy={act.busy} onSet={act.setHunger} />}
      </div>
      {canEdit && (
        <>
          <FeedButton campaignId={campaignId} characterId={characterId} />
          <HealRow
            full={hunger >= HUNGER_MAX}
            busy={act.busy}
            hitDie={basics?.hitDie ?? 8}
            conMod={basics?.conMod ?? 0}
            onHeal={act.heal}
          />
        </>
      )}
      <p className="text-sm text-muted-foreground">
        Short and Long Rests restore no HP or Hit Dice for a vampire. Spell slots and
        features still reset.
      </p>
      {canEdit && hasFrenzy && (
        <FrenzyArt characterId={characterId} onProblem={act.problem} />
      )}
      <SiredVictims campaignId={campaignId} characterId={characterId} />
      {isDM && (
        <div className="flex flex-wrap gap-3">
          {hasFrenzy && (
            <DmFrenzy
              frenzied={frenzied}
              busy={act.busy}
              onEnd={act.endFrenzy}
              onCall={act.callFrenzyCheck}
            />
          )}
          <Button
            variant="outline"
            className="h-11"
            disabled={act.busy}
            onClick={act.cure}
          >
            Cure {name}
          </Button>
        </div>
      )}
      <SaidLine said={act.said} />
    </Section>
  );
}

function HungerReadout({ hunger, frenzied }: { hunger: number; frenzied: boolean }) {
  const full = hunger >= HUNGER_MAX || frenzied;
  return (
    <div className="flex flex-col">
      <span className="font-semibold">
        Hunger {hunger} / {HUNGER_MAX}
      </span>
      <span
        className={full ? "text-sm text-destructive" : "text-sm text-muted-foreground"}
      >
        {hungerStatus(hunger, frenzied)}
      </span>
    </div>
  );
}

/** The DM sets Hunger by hand (decision 0073). */
function DmHunger({
  hunger,
  busy,
  onSet,
}: {
  hunger: number;
  busy: boolean;
  onSet: (value: number) => void;
}) {
  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        className="size-11"
        aria-label="Lower Hunger"
        disabled={busy || hunger <= 0}
        onClick={() => onSet(hunger - 1)}
      >
        −
      </Button>
      <Button
        variant="outline"
        className="size-11"
        aria-label="Raise Hunger"
        disabled={busy || hunger >= HUNGER_MAX}
        onClick={() => onSet(hunger + 1)}
      >
        +
      </Button>
    </div>
  );
}

function HealRow({
  full,
  busy,
  hitDie,
  conMod,
  onHeal,
}: {
  full: boolean;
  busy: boolean;
  hitDie: number;
  conMod: number;
  onHeal: (hitDie: number, conMod: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        className="h-11"
        disabled={busy || full}
        onClick={() => onHeal(hitDie, conMod)}
      >
        <HeartPulse aria-hidden="true" className="size-4" />
        Heal: +1 Hunger
      </Button>
      <span className="text-sm text-muted-foreground">
        {full
          ? "Hunger is full: feed first."
          : `Regain one Hit Die (1d${String(hitDie)}) ${signed(conMod)} HP.`}
      </span>
    </div>
  );
}

function Section({ children }: { children: ReactNode }) {
  return (
    <section
      aria-label="Vampire"
      className="flex flex-col gap-3 border border-border p-3"
    >
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Vampire
      </h3>
      {children}
    </section>
  );
}

function SaidLine({ said }: { said: Said }) {
  if (!said) return null;
  return (
    <p
      role={said.problem ? "alert" : "status"}
      className={said.problem ? "text-sm text-destructive" : "text-sm"}
    >
      {said.text}
    </p>
  );
}
