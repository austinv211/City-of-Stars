import { toast } from "sonner";
import { useRollRequests } from "@/core/hooks/useRollRequests";
import { rollLabel, type Advantage } from "@/core/lib/rollRequests";
import { answerRollRequest } from "@/core/lib/rollRequestsApi";
// The dice system is app-wide but lives in the encounter feature (see QuickRolls).
import { useDice } from "@/features/encounter/context/DiceContext";
import type { CheckModifiers } from "../../lib/checkModifiers";
import { answerPlan } from "../../lib/rollAnswer";
import { RollPrompt } from "./RollPrompt";

const failed = (e: unknown) =>
  toast.error(e instanceof Error ? e.message : "That didn't go through. Try again.");

/** The DM's open roll requests for this character, answered here (R21, R22). */
export function SheetRollRequests({
  character,
  checks,
}: {
  character: { id: string; name: string; campaign_id: string };
  checks: CheckModifiers;
}) {
  const requests = useRollRequests(character.campaign_id);
  const { rollPool } = useDice();
  const mine = requests.flatMap((r) => {
    const target = r.targets.find((t) => t.character_id === character.id);
    return target ? [{ r, target }] : [];
  });
  if (mine.length === 0) return null;

  return (
    <div className="space-y-3">
      {mine.map(({ r, target }) => {
        const plan = answerPlan(r, checks);
        const label = rollLabel(r);
        return (
          <RollPrompt
            key={target.id}
            label={label}
            message={r.message}
            dc={r.dc}
            advantage={r.advantage as Advantage}
            plan={plan}
            answer={
              target.status === "answered" && target.total !== null
                ? { total: target.total, method: target.method ?? "app" }
                : null
            }
            onRoll={async () => {
              try {
                const total = await rollPool({
                  campaignId: character.campaign_id,
                  encounterId: r.encounter_id,
                  characterName: character.name,
                  pool: [{ sides: plan.sides, count: plan.count }],
                  modifier: plan.modifier,
                  advantage: r.advantage === "advantage",
                  disadvantage: r.advantage === "disadvantage",
                  rollType: label,
                  record: false,
                });
                await answerRollRequest(
                  target.id,
                  total - plan.modifier,
                  plan.modifier,
                  "app",
                );
              } catch (e) {
                failed(e);
              }
            }}
            onTable={async (face) => {
              try {
                await answerRollRequest(target.id, face, plan.modifier, "table");
              } catch (e) {
                failed(e);
              }
            }}
          />
        );
      })}
    </div>
  );
}
