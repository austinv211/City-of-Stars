import { useState } from "react";
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ChoiceOption, ChoiceState } from "@/lib/ruleset/engine";
import { ChoicePicker } from "./ChoicePicker";

/** Spell choices get their own picker (decision 0010, R2, R4). */

const spell = (
  value: string,
  label: string,
  level: number,
  extra: Partial<NonNullable<ChoiceOption["spell"]>> = {},
): ChoiceOption => ({
  value,
  label,
  hint: `Level ${String(level)} evocation`,
  spell: {
    level,
    school: "evocation",
    castingTime: "Action",
    range: "120 feet",
    concentration: false,
    ritual: false,
    summary: `**${label}.** Does a thing.`,
    ...extra,
  },
});

const OPTIONS = [
  spell("fire-bolt", "Fire Bolt", 0, { damage: "1d10 fire" }),
  spell("light", "Light", 0),
  spell("alarm", "Alarm", 1, { ritual: true, school: "abjuration" }),
  spell("sleep", "Sleep", 1, { concentration: true, school: "enchantment" }),
];

function Harness({
  choose = "spell",
  options = OPTIONS,
  count = 2,
}: {
  choose?: ChoiceState["choose"];
  options?: ChoiceOption[];
  count?: number;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const choice: ChoiceState = {
    path: "class:wizard/spells-1",
    label: "Spellbook spells",
    source: "Class: Wizard",
    choose,
    count,
    remaining: count - picked.length,
    picked,
    options,
  };
  return <ChoicePicker choice={choice} onChange={setPicked} />;
}

const row = (name: string) =>
  screen.getByRole("checkbox", { name: new RegExp(`^${name}`) });

describe("SpellPicker", () => {
  it("R4: each spell is one compact row of facts; the description waits until asked", async () => {
    render(<Harness />);
    const fireBolt = row("Fire Bolt");
    expect(fireBolt).toHaveTextContent("Cantrip");
    expect(fireBolt).toHaveTextContent("120 feet");
    expect(fireBolt).toHaveTextContent("1d10 fire");
    expect(row("Alarm")).toHaveTextContent("Ritual");
    expect(row("Sleep")).toHaveTextContent("Concentration");
    expect(
      screen.queryByText("Does a thing.", { exact: false }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Details: Fire Bolt" }));
    const details = screen.getByText("Does a thing.", { exact: false });
    expect(details.closest("div")).not.toHaveTextContent("**");
    expect(
      within(details.closest("div") as HTMLElement).getByText("Fire Bolt."),
    ).toBeInTheDocument();
  });

  it("R4: picks show in a tray, and removing one there unpicks it", async () => {
    render(<Harness count={3} />);
    await userEvent.click(row("Fire Bolt"));
    await userEvent.click(row("Alarm"));
    const tray = screen.getByRole("list", { name: "Picked" });
    expect(within(tray).getAllByRole("listitem")).toHaveLength(2);

    await userEvent.click(
      within(tray).getByRole("button", { name: "Remove Fire Bolt" }),
    );
    expect(row("Fire Bolt")).toHaveAttribute("aria-checked", "false");
    expect(within(tray).getAllByRole("listitem")).toHaveLength(1);
  });

  it("R4: spells run by level, then name; long casting times keep only the kind", () => {
    render(
      <Harness
        options={[
          spell("shield", "Shield", 1, {
            castingTime: "Reaction, which you take when you are hit by an attack",
          }),
          spell("burning-hands", "Burning Hands", 1),
          spell("light", "Light", 0),
        ]}
      />,
    );
    const names = screen
      .getAllByRole("checkbox")
      .map((el) => el.textContent.split(/(?=Cantrip|1st)/)[0]);
    expect(names).toEqual(["Light", "Burning Hands", "Shield"]);
    expect(row("Shield")).toHaveTextContent("Evocation · Reaction · 120 feet");
  });

  it("R4: a level filter narrows the list", async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole("radio", { name: "1st" }));
    expect(
      screen.queryByRole("checkbox", { name: /^Fire Bolt/ }),
    ).not.toBeInTheDocument();
    expect(row("Alarm")).toBeInTheDocument();
  });

  it("R4: preparing before the spellbook is chosen says what to do first", () => {
    render(<Harness choose="prepared-spell" options={[]} count={4} />);
    expect(screen.getByText(/pick your spellbook spells first/i)).toBeInTheDocument();
  });
});

describe("other pickers", () => {
  it("R4: hints read as plain text, not Markdown", () => {
    render(
      <Harness
        choose="feat"
        count={1}
        options={[
          { value: "alert", label: "Alert", hint: "**Initiative.** _Add_ your bonus." },
        ]}
      />,
    );
    expect(screen.getByRole("radio", { name: /^Alert/ })).toHaveTextContent(
      "Initiative. Add your bonus.",
    );
  });
});
