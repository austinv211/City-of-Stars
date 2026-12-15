import { useId, useState } from "react";
import { Button } from "@/core/components/ui/button";
import { Input } from "@/core/components/ui/input";
import { Label } from "@/core/components/ui/label";
import { cn } from "@/lib/utils";
import {
  formatMoney,
  usesDndCoins,
  walletValue,
  type Currency,
  type Wallet,
} from "@/core/lib/currency";
import { moneyChange, type MoneyMode } from "../../lib/moneyChange";

const CONFLICT = "40001";
const COIN_COLOR: Record<string, string> = {
  pp: "var(--coin-pp)",
  gp: "var(--secondary)",
  ep: "var(--coin-ep)",
  sp: "var(--coin-sp)",
  cp: "var(--coin-cp)",
};

/** The 1-GP denomination, else the largest: what the coin picker starts on. */
function defaultDenom(c: Currency): string {
  return (c.denominations.find((d) => d.value === c.gpValue) ?? c.denominations[0]).id;
}

function Segment({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "-ml-px h-11 min-w-10 border border-border px-3 text-sm font-semibold first:ml-0",
        on
          ? "bg-accent text-accent-foreground"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function Balance({ wallet, currency }: { wallet: Wallet; currency: Currency }) {
  if (currency.kind === "decimal") {
    return (
      <p
        aria-label="Balance"
        className="bg-input p-4 text-3xl font-bold tabular-nums text-success"
      >
        {formatMoney(wallet, currency)}
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <ul
        className="grid gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${String(currency.denominations.length)}, minmax(0, 1fr))`,
        }}
      >
        {currency.denominations.map((d) => {
          const count = wallet[d.id] ?? 0;
          return (
            <li
              key={d.id}
              aria-label={`${count.toLocaleString()} ${d.symbol}`}
              className="flex flex-col items-center gap-1.5 bg-input py-2.5"
            >
              {COIN_COLOR[d.id] && usesDndCoins(currency) && (
                <span
                  aria-hidden="true"
                  className="size-3.5 rounded-full"
                  style={{ background: COIN_COLOR[d.id] }}
                />
              )}
              <span className="text-lg font-bold tabular-nums">
                {count.toLocaleString()}
              </span>
              <span className="text-xs text-muted-foreground">{d.symbol}</span>
            </li>
          );
        })}
      </ul>
      {usesDndCoins(currency) && (
        <p className="text-sm text-muted-foreground">
          Worth{" "}
          {(walletValue(wallet, currency) / currency.gpValue).toLocaleString("en-US", {
            maximumFractionDigits: 2,
          })}{" "}
          GP in all
        </p>
      )}
    </div>
  );
}

function AmountInput({
  currency,
  value,
  onChange,
  onEnter,
}: {
  currency: Currency;
  value: string;
  onChange: (text: string) => void;
  onEnter: () => void;
}) {
  const id = useId();
  const prefix = currency.kind === "decimal" && !currency.symbolAfter;
  return (
    <div className="flex flex-1 flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        Amount
      </Label>
      <div className="relative">
        {prefix && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-lg text-muted-foreground"
          >
            {currency.denominations[0].symbol}
          </span>
        )}
        <Input
          id={id}
          inputMode={currency.kind === "decimal" ? "decimal" : "numeric"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onEnter();
          }}
          className={cn("h-11 text-lg tabular-nums", prefix && "pl-7")}
        />
      </div>
    </div>
  );
}

function CoinPicker({
  currency,
  value,
  onChange,
}: {
  currency: Currency;
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div role="group" aria-label="Coin" className="flex">
      {currency.denominations.map((d) => (
        <Segment key={d.id} on={value === d.id} onClick={() => onChange(d.id)}>
          {d.symbol}
        </Segment>
      ))}
    </div>
  );
}

/**
 * A character's money in the campaign's currency (R14, decision 0039):
 * Spend or Add, an amount, a preview of what's left, then one tap. The save
 * is checked against the money that was shown, so two people changing it at
 * once can't lose either change.
 */
export function MoneyCard({
  wallet,
  currency,
  canEdit,
  onSave,
}: {
  wallet: Wallet;
  currency: Currency;
  canEdit: boolean;
  onSave: (expected: Wallet, next: Wallet) => Promise<void>;
}) {
  const [mode, setMode] = useState<MoneyMode>("spend");
  const [text, setText] = useState("");
  const [denomId, setDenomId] = useState(() => defaultDenom(currency));
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const headingId = useId();

  const change = moneyChange(wallet, currency, mode, text, denomId);

  async function apply() {
    if (!change.next) {
      setProblem(change.blocked ?? null);
      return;
    }
    setSaving(true);
    setProblem(null);
    try {
      await onSave(wallet, change.next);
      setText("");
    } catch (err) {
      setProblem(
        (err as { code?: string }).code === CONFLICT
          ? "Someone changed this money just now. Check it and try again."
          : "The money couldn't be saved. Try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <h4 id={headingId} className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Money
      </h4>
      <Balance wallet={wallet} currency={currency} />
      {canEdit && (
        <>
          <div className="grid grid-cols-2">
            <Segment on={mode === "spend"} onClick={() => setMode("spend")}>
              Spend
            </Segment>
            <Segment on={mode === "add"} onClick={() => setMode("add")}>
              Add
            </Segment>
          </div>
          <div className="flex items-end gap-2">
            <AmountInput
              currency={currency}
              value={text}
              onChange={setText}
              onEnter={() => void apply()}
            />
            {currency.kind === "coins" && (
              <CoinPicker currency={currency} value={denomId} onChange={setDenomId} />
            )}
          </div>
          <div className="space-y-1 bg-input p-3">
            <span className="text-xs text-muted-foreground">After</span>
            <p
              data-testid="money-after"
              aria-live="polite"
              className={cn(
                "font-semibold tabular-nums",
                text.trim() !== "" && !change.next && "text-destructive",
              )}
            >
              {change.after}
            </p>
          </div>
          {problem && (
            <p role="alert" className="text-sm text-destructive">
              {problem}
            </p>
          )}
          {/* Blocked, it stays pressable so a tap can say why (decision
              0045), and looks muted rather than a dimmed blue. */}
          <Button
            className={cn(
              "h-12 w-full",
              !change.next &&
                "cursor-not-allowed bg-border text-muted-foreground hover:bg-border",
            )}
            aria-disabled={!change.next}
            title={change.blocked}
            disabled={saving}
            onClick={() => void apply()}
          >
            {change.label}
          </Button>
        </>
      )}
    </section>
  );
}
