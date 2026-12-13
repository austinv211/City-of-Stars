import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ChoiceState } from "@/lib/ruleset/engine";
import type { SheetChoices } from "../hooks/useSheetChoices";
import type { CharacterFeature } from "../types/character.types";
import { FeatureRow } from "./FeatureRow";

/** Feature rows with their choices (plan feature-choices, R1, R7, R8). */

const feature = (over: Partial<CharacterFeature> = {}): CharacterFeature => ({
  id: "f1",
  character_id: "c",
  name: "Fighting Style",
  description: "You gain a Fighting Style feat.",
  source: "class",
  level_gained: 1,
  choice: null,
  sort_order: 100,
  ...over,
});

const fightingStyle = (picked: string[] = []): ChoiceState => ({
  path: "class:fighter/fighting-style",
  label: "Fighting Style feat",
  source: "Class: Fighter",
  choose: "feat",
  count: 1,
  remaining: 1 - picked.length,
  picked,
  options: [
    {
      value: "archery",
      label: "Archery",
      hint: "+2 to attack rolls with Ranged weapons.",
    },
    { value: "defense", label: "Defense", hint: "+1 AC while wearing armor." },
  ],
});

const sheet = (over: Partial<SheetChoices> = {}) =>
  ({
    onChoice: vi.fn(),
    busy: false,
    abilityTotals: undefined,
    ...over,
  }) as unknown as SheetChoices;

function renderRow(props: Partial<Parameters<typeof FeatureRow>[0]> = {}) {
  render(
    <FeatureRow
      feature={feature()}
      canEdit
      choices={[fightingStyle()]}
      sheet={sheet()}
      onRemove={vi.fn()}
      onSaveNote={vi.fn()}
      {...props}
    />,
  );
}

describe("FeatureRow", () => {
  it("R1: a row with a choice shows its options and what each does, and no text box", async () => {
    const s = sheet();
    renderRow({ sheet: s });
    expect(screen.getByRole("radio", { name: /Defense/ })).toHaveTextContent(
      "+1 AC while wearing armor.",
    );
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: /Defense/ }));
    expect(s.onChoice).toHaveBeenCalledWith("class:fighter/fighting-style", [
      "defense",
    ]);
  });

  it("R7: a legacy note stays visible and can be cleared; custom rows keep notes", async () => {
    const onSaveNote = vi.fn();
    renderRow({ choices: [], feature: feature({ choice: "Defense" }), onSaveNote });
    expect(screen.getByText("Defense")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Clear the note/ }));
    expect(onSaveNote).toHaveBeenCalledWith("");
  });

  it("R7: a custom feature keeps its notes field", () => {
    renderRow({
      choices: [],
      feature: feature({ source: "custom", name: "Lucky charm" }),
    });
    expect(
      screen.getByRole("textbox", { name: "Notes for Lucky charm" }),
    ).toBeInTheDocument();
  });

  it("R8: a viewer sees the pick, with no controls", () => {
    renderRow({ canEdit: false, choices: [fightingStyle(["defense"])] });
    expect(screen.getByText("Defense")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });
});
