import { useId, useState } from "react";
import { Button } from "@/core/components/ui/button";
import { Input } from "@/core/components/ui/input";
import { Label } from "@/core/components/ui/label";
import { Textarea } from "@/core/components/ui/textarea";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/core/components/ui/responsive-dialog";
import type { Currency } from "@/core/lib/currency";
import { CampaignIconPicker } from "@/core/components/CampaignIconPicker";
import { MoneyStep } from "./MoneyStep";
import { currencyChoice, type MoneyChoice } from "../lib/campaignSetup";

export interface NewCampaign {
  name: string;
  icon: string | null;
  description: string | null;
  currency: Currency;
}

const START: MoneyChoice = { kind: "dnd" };

function BasicsStep({
  name,
  onName,
  icon,
  onIcon,
  description,
  onDescription,
  nameError,
  onEnter,
}: {
  name: string;
  onName: (v: string) => void;
  icon: string | null;
  onIcon: (v: string | null) => void;
  description: string;
  onDescription: (v: string) => void;
  nameError: boolean;
  onEnter: () => void;
}) {
  const nameId = useId();
  const descId = useId();
  return (
    <div className="space-y-5">
      {/* Top-aligned, with Label's own style, so "Icon" sits level with
          "Name" (issue #30). */}
      <div className="flex items-start gap-3">
        <div className="space-y-1.5">
          <div>
            <span className="text-sm font-medium leading-none">Icon</span>
          </div>
          <CampaignIconPicker
            icon={icon}
            onChange={(next) => {
              onIcon(next);
              return Promise.resolve();
            }}
          />
        </div>
        <div className="flex-1 space-y-1.5">
          <Label htmlFor={nameId}>Name</Label>
          <Input
            id={nameId}
            value={name}
            onChange={(e) => onName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onEnter();
              }
            }}
            placeholder="City of Stars"
            aria-invalid={nameError}
            className="h-11 text-base"
          />
        </div>
      </div>
      {nameError && (
        <p role="alert" className="-mt-3 text-sm text-destructive">
          Give the campaign a name.
        </p>
      )}
      <div className="space-y-1.5">
        <Label htmlFor={descId}>
          Description <span className="text-muted-foreground">(optional)</span>
        </Label>
        <Textarea
          id={descId}
          rows={4}
          value={description}
          onChange={(e) => onDescription(e.target.value)}
          placeholder="What's this campaign about?"
        />
        <p className="text-xs text-muted-foreground">
          You can format it and add pictures from the campaign page.
        </p>
      </div>
    </div>
  );
}

/**
 * Making a campaign (R17, decision 0040): Basics, then Money. Nothing is
 * created until the last step, so Enter on the name can't skip the money,
 * and the campaign and its currency are saved in one insert.
 */
export function NewCampaignDialog({
  open,
  onOpenChange,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (campaign: NewCampaign) => Promise<void>;
}) {
  const [step, setStep] = useState<"basics" | "money">("basics");
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [tried, setTried] = useState(false);
  const [money, setMoney] = useState<MoneyChoice>(START);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const choice = currencyChoice(money);
  const nameError = tried && !name.trim();

  function next() {
    setTried(true);
    if (name.trim()) setStep("money");
  }

  async function create() {
    if (!choice.currency) return;
    setSaving(true);
    setProblem(null);
    try {
      await onCreate({
        name: name.trim(),
        icon,
        description: description.trim() || null,
        currency: choice.currency,
      });
    } catch {
      setProblem("The campaign couldn't be created. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>New campaign</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Step {step === "basics" ? "1" : "2"} of 2 ·{" "}
            {step === "basics" ? "Basics" : "Money"}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          {step === "basics" ? (
            <BasicsStep
              name={name}
              onName={setName}
              icon={icon}
              onIcon={setIcon}
              description={description}
              onDescription={setDescription}
              nameError={nameError}
              onEnter={next}
            />
          ) : (
            <MoneyStep value={money} onChange={setMoney} result={choice} />
          )}
          {problem && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {problem}
            </p>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          {step === "basics" ? (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={next}>Next: Money</Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setStep("basics")}>
                Back
              </Button>
              <Button
                disabled={!choice.currency || saving}
                onClick={() => void create()}
              >
                {saving ? "Creating…" : "Create campaign"}
              </Button>
            </>
          )}
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
