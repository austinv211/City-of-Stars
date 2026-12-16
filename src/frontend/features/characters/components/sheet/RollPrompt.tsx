import { useId, useState } from "react";
import { Dices } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { Input } from "@/core/components/ui/input";
import { Label } from "@/core/components/ui/label";
import { aOrAn, outcome, type Advantage } from "@/core/lib/rollRequests";
import { checkFace, type AnswerPlan } from "../../lib/rollAnswer";

export interface RollPromptProps {
  label: string;
  /** The heading, when the DM didn't ask: an add-on's own save. */
  title?: string;
  message: string;
  /** Only when the DM shows it. */
  dc: number | null;
  advantage: Advantage;
  plan: AnswerPlan;
  answer: { total: number; method: string } | null;
  onRoll: () => Promise<void>;
  onTable: (face: number) => Promise<void>;
}

const sign = (n: number) => (n >= 0 ? `+${String(n)}` : String(n));
const dieName = (p: AnswerPlan) =>
  p.count === 1 ? `d${String(p.sides)}` : `${String(p.count)}d${String(p.sides)}`;

function Answered({
  answer,
  dc,
}: {
  answer: { total: number; method: string };
  dc: number | null;
}) {
  const verdict = outcome(answer.total, dc);
  if (verdict) {
    return (
      <p className="font-medium">
        {`You rolled ${String(answer.total)} · ${verdict === "pass" ? "Pass" : "Fail"}`}
      </p>
    );
  }
  return (
    <p className="text-sm">
      {`You rolled ${String(answer.total)}${answer.method === "table" ? " with table dice" : ""}. The DM has it.`}
    </p>
  );
}

function TableDice({
  plan,
  onSend,
}: {
  plan: AnswerPlan;
  onSend: (face: number) => void;
}) {
  const [text, setText] = useState("");
  const id = useId();
  const check = checkFace(text, plan);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{`What the ${dieName(plan)} shows`}</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          inputMode="numeric"
          className="w-24"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Button disabled={!check.ok} onClick={() => check.ok && onSend(check.face)}>
          Send
        </Button>
      </div>
      {text.trim() !== "" && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {check.ok
            ? `${text.trim()} ${sign(plan.modifier).replace(/^([+-])/, "$1 ")} = ${String(check.total)}`
            : check.message}
        </p>
      )}
    </div>
  );
}

/** A DM's request for a roll, answered from the sheet (R21–R23). */
export function RollPrompt(p: RollPromptProps) {
  const titleId = useId();
  const [table, setTable] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = (work: Promise<void>) => {
    setBusy(true);
    void work.finally(() => setBusy(false));
  };
  return (
    <section
      aria-labelledby={titleId}
      className="space-y-3 border border-l-4 border-border border-l-primary bg-card p-4"
    >
      <h2 id={titleId} className="flex items-center gap-2 font-semibold">
        <Dices className="size-4 text-primary" aria-hidden />
        {p.title ?? `The DM asks for ${aOrAn(p.label)}`}
      </h2>
      {p.message && <p className="text-sm italic">{`“${p.message}”`}</p>}
      <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
        {p.dc !== null && <span>{`DC ${String(p.dc)}`}</span>}
        {p.advantage !== "normal" && (
          <span>
            {p.advantage === "advantage" ? "With advantage" : "With disadvantage"}
          </span>
        )}
      </div>
      {p.answer ? (
        <Answered answer={p.answer} dc={p.dc} />
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => run(p.onRoll())}>
              {`Roll ${sign(p.plan.modifier)}`}
            </Button>
            <Button
              variant="outline"
              aria-expanded={table}
              onClick={() => setTable((t) => !t)}
            >
              Table dice
            </Button>
          </div>
          {table && <TableDice plan={p.plan} onSend={(face) => run(p.onTable(face))} />}
        </>
      )}
    </section>
  );
}
