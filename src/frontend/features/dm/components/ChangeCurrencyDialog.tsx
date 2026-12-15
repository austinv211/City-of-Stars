import { useState } from "react";
import { Button } from "@/core/components/ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/core/components/ui/responsive-dialog";
import {
  convertWallet,
  formatMoney,
  walletValue,
  type Currency,
  type Wallet,
} from "@/core/lib/currency";
import { MoneyStep } from "./MoneyStep";
import { choiceFor, currencyChoice, sameCurrency } from "../lib/campaignSetup";

export interface NamedWallet {
  name: string;
  money: Wallet;
}

/** Whether converting `w` drops a remainder smaller than the new money's unit. */
function losesChange(w: Wallet, from: Currency, to: Currency): boolean {
  return (walletValue(w, from) * to.gpValue) % from.gpValue !== 0;
}

function Preview({
  wallets,
  from,
  to,
}: {
  wallets: NamedWallet[];
  from: Currency;
  to: Currency;
}) {
  const lossy = wallets.some((w) => losesChange(w.money, from, to));
  return (
    <div className="space-y-2">
      <table className="w-full text-sm tabular-nums">
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th className="py-2 font-medium">Character</th>
            <th className="font-medium">Now</th>
            <th className="font-medium">After</th>
          </tr>
        </thead>
        <tbody>
          {wallets.map((w) => (
            <tr key={w.name} className="border-t border-border">
              <td className="py-2.5 font-semibold">{w.name}</td>
              <td className="text-muted-foreground">{formatMoney(w.money, from)}</td>
              <td>{formatMoney(convertWallet(w.money, from, to), to)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm text-muted-foreground">
        {lossy
          ? "Every wallet converts at once. Amounts smaller than the new money's smallest coin round down."
          : "Every wallet converts at once, at the GP rate of each currency."}
      </p>
    </div>
  );
}

/**
 * Changing a campaign's money (R19, decision 0040): pick the new money, see
 * every wallet before and after, then convert them all in one step.
 */
export function ChangeCurrencyDialog({
  open,
  onOpenChange,
  from,
  wallets,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  from: Currency;
  wallets: NamedWallet[];
  onConfirm: (currency: Currency) => Promise<void>;
}) {
  const [choice, setChoice] = useState(() => choiceFor(from));
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const result = currencyChoice(choice);
  const to = result.currency;
  const changed = to !== undefined && !sameCurrency(from, to);

  async function confirm() {
    if (!to || !changed) return;
    setSaving(true);
    setProblem(null);
    try {
      await onConfirm(to);
    } catch {
      setProblem("The money couldn't be changed. Nothing was converted. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent widthClassName="md:max-w-xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Change money</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="space-y-5">
          <MoneyStep
            value={choice}
            onChange={setChoice}
            result={result}
            intro="Pick the new money. Every character's wallet converts to it at the GP rate."
          />
          {changed && <Preview wallets={wallets} from={from} to={to} />}
          {problem && (
            <p role="alert" className="text-sm text-destructive">
              {problem}
            </p>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!changed || saving} onClick={() => void confirm()}>
            Change and convert {wallets.length} wallet{wallets.length === 1 ? "" : "s"}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
