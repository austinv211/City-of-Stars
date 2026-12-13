import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { SheetChoices } from "../hooks/useSheetChoices";
import { EditBar, UnsavedDialog } from "./EditBar";

/** The pinned edit bar (plan feature-choices, R4, R10; decision 0017). */

const sheet = (over: Partial<SheetChoices> = {}) =>
  ({
    unsaved: 2,
    busy: false,
    error: null,
    preview: ["STR 16 → 18", "Removes Feature: Defense"],
    removals: [],
    toggleKeep: vi.fn(),
    save: vi.fn(() => Promise.resolve(true)),
    discard: vi.fn(),
    ...over,
  }) as unknown as SheetChoices;

describe("EditBar", () => {
  it("R10: shows the unsaved count with Save, Discard and Done Editing", async () => {
    const s = sheet();
    render(<EditBar sheet={s} onDone={vi.fn()} editing placement="bottom" />);
    expect(screen.getByText("2 unsaved picks")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(s.save).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Done Editing/ })).toBeInTheDocument();
  });

  it("R4: Changes shows what saving will do", async () => {
    render(<EditBar sheet={sheet()} onDone={vi.fn()} editing placement="bottom" />);
    await userEvent.click(screen.getByRole("button", { name: /Changes/ }));
    expect(screen.getByText("STR 16 → 18")).toBeInTheDocument();
  });

  it("R10: outside edit mode there's no Done Editing", () => {
    render(
      <EditBar sheet={sheet()} onDone={vi.fn()} editing={false} placement="bottom" />,
    );
    expect(
      screen.queryByRole("button", { name: /Done Editing/ }),
    ).not.toBeInTheDocument();
  });
});

describe("Keeping list values (decision 0022)", () => {
  it("R4: each list value the change removes can be kept", async () => {
    const removal = {
      key: "damage_resistances:acid",
      label: "Resistance",
      value: "acid",
    };
    const s = sheet({ removals: [{ ...removal, kept: false }] });
    render(<EditBar sheet={s} onDone={vi.fn()} editing placement="bottom" />);
    await userEvent.click(screen.getByRole("button", { name: "Changes" }));
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Keep Resistance: Acid" }),
    );
    expect(s.toggleKeep).toHaveBeenCalledWith(removal);
  });
});

describe("EditBar outside edit mode (decision 0024)", () => {
  it("R5: offers Edit Character to the owner, pinned in the bar", async () => {
    const onEdit = vi.fn();
    render(
      <EditBar
        sheet={sheet({ unsaved: 0 })}
        onDone={vi.fn()}
        onEdit={onEdit}
        editing={false}
        placement="bottom"
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Edit Character/ }));
    expect(onEdit).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  });

  it("R6: Changes keeps its name for screen readers when its label hides on phones", () => {
    render(<EditBar sheet={sheet()} onDone={vi.fn()} editing placement="bottom" />);
    expect(screen.getByRole("button", { name: "Changes" })).toBeInTheDocument();
  });
});

describe("UnsavedDialog", () => {
  it("R10: Save saves, then carries on leaving", async () => {
    const s = sheet();
    const onLeave = vi.fn();
    render(<UnsavedDialog open sheet={s} onStay={vi.fn()} onLeave={onLeave} />);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(s.save).toHaveBeenCalled();
    expect(onLeave).toHaveBeenCalled();
  });

  it("R10: a failed save stays on the sheet", async () => {
    const s = sheet({ save: vi.fn(() => Promise.resolve(false)) });
    const onLeave = vi.fn();
    render(<UnsavedDialog open sheet={s} onStay={vi.fn()} onLeave={onLeave} />);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onLeave).not.toHaveBeenCalled();
  });

  it("R10: Discard drops the picks and leaves; Keep editing stays", async () => {
    const s = sheet();
    const onLeave = vi.fn();
    const onStay = vi.fn();
    render(<UnsavedDialog open sheet={s} onStay={onStay} onLeave={onLeave} />);
    await userEvent.click(screen.getByRole("button", { name: "Discard" }));
    expect(s.discard).toHaveBeenCalled();
    expect(onLeave).toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(onStay).toHaveBeenCalled();
  });
});
