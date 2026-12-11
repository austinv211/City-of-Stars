import { useMemo, useReducer } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { loadRulesetFromDisk } from "@/lib/ruleset/disk";
import { buildCharacter, indexContent } from "@/lib/ruleset/engine";
import { wizardSelection } from "../../lib/createCharacter";
import { INITIAL_WIZARD_STATE, wizardReducer } from "../../types/character.types";
import { Step4_Choices } from "./Step4_Choices";

const ruleset = indexContent(loadRulesetFromDisk("dnd-2024").content);

function Harness({ onNext }: { onNext: () => void }) {
  const [state, dispatch] = useReducer(wizardReducer, {
    ...INITIAL_WIZARD_STATE,
    step: 4,
    name: "Wren",
    species: "human",
    characterClass: "rogue",
    background: "criminal",
    backgroundAbilities: { dexterity: 2, intelligence: 1 },
  });
  const built = useMemo(
    () => buildCharacter(ruleset, wizardSelection(state), state.decisions),
    [state],
  );
  return (
    <Step4_Choices
      state={state}
      dispatch={dispatch}
      onNext={onNext}
      ruleset={ruleset}
      built={built}
    />
  );
}

const card = (label: string) => screen.getByRole("region", { name: label });
const next = () => screen.getByRole("button", { name: "Next: Portrait" });

describe("Step4_Choices", () => {
  it("R4: shows each grant with where it came from", () => {
    render(<Harness onNext={vi.fn()} />);
    const grants = screen.getByRole("region", { name: "What you get" });
    expect(within(grants).getByText("Stealth")).toBeInTheDocument();
    expect(within(grants).getAllByText(/Criminal/).length).toBeGreaterThan(0);
    expect(within(grants).getAllByText(/Rogue/).length).toBeGreaterThan(0);
  });

  it("R4: Next stays blocked, and says why, until every choice is made", async () => {
    const onNext = vi.fn();
    render(<Harness onNext={onNext} />);
    expect(next()).toBeDisabled();
    expect(
      screen.getByText(/Make the \d+ remaining choices to continue/),
    ).toBeInTheDocument();

    for (let guard = 0; guard < 40; guard++) {
      const open = document.querySelector("[data-choice-open='true']");
      if (!open) break;
      const option = open.querySelector<HTMLElement>(
        "[role=radio]:not([disabled]), [role=checkbox][aria-checked=false]:not([disabled])",
      );
      if (!option)
        throw new Error(`no option left in ${open.getAttribute("data-choice") ?? "?"}`);
      await userEvent.click(option);
    }

    expect(next()).toBeEnabled();
    await userEvent.click(next());
    expect(onNext).toHaveBeenCalledOnce();
  });

  it("R4: a filled choice collapses to its pick and can be changed", async () => {
    render(<Harness onNext={vi.fn()} />);
    await userEvent.click(
      within(card("Versatile")).getByRole("radio", { name: /^Tough/ }),
    );

    expect(within(card("Versatile")).queryByRole("radio")).not.toBeInTheDocument();
    expect(within(card("Versatile")).getByText("Tough")).toBeInTheDocument();

    await userEvent.click(
      within(card("Versatile")).getByRole("button", { name: /Change/ }),
    );
    expect(
      within(card("Versatile")).getByRole("radio", { name: /^Tough/ }),
    ).toBeChecked();
  });
});
