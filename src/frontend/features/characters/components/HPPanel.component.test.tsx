import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CharacterWithScores } from "../types/character.types";
import { HPPanel } from "./HPPanel";

/**
 * The sheet's Hit Points card (plan hp-panel-refactor, #61): what it saves
 * and shows, kept while it is split up.
 */

const fx = vi.hoisted(() => ({
  update: vi.fn(),
  audit: vi.fn(() => Promise.resolve()),
  roll: vi.fn(() => Promise.resolve(6)),
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: () => ({
      update: (u: unknown) => {
        fx.update(u);
        return { eq: () => Promise.resolve({ error: null }) };
      },
    }),
  },
}));
vi.mock("@/core/context/AuthContext", () => ({
  useAuth: () => ({ user: { id: "u1" } }),
}));
vi.mock("../lib/auditLog", () => ({ logAudit: fx.audit }));
vi.mock("../hooks/useHitDiceRoll", () => ({ useHitDiceRoll: () => fx.roll }));
vi.mock("../hooks/useRest", () => ({
  useRest: () => ({
    longRest: vi.fn(),
    shortRest: vi.fn(),
    resting: false,
    limit: null,
    checking: false,
    checkLimit: vi.fn(),
  }),
}));

const hero = {
  id: "c1",
  campaign_id: "camp",
  name: "Isolde",
  class: "Fighter",
  level: 3,
  hp_current: 12,
  hp_max: 28,
  hp_temp: 0,
  hit_dice_current: 2,
  death_save_successes: 0,
  death_save_failures: 0,
} as unknown as CharacterWithScores;

function setup(over: Partial<CharacterWithScores> = {}) {
  const onRefresh = vi.fn();
  const props = {
    character: { ...hero, ...over },
    constitutionScore: 14,
    isOwn: true,
    onSlotsLongRest: () => Promise.resolve(),
    onRefresh,
  };
  const view = render(<HPPanel {...props} />);
  return {
    onRefresh,
    rerender: (c: Partial<CharacterWithScores>) =>
      view.rerender(<HPPanel {...props} character={{ ...hero, ...c }} />),
  };
}

describe("HPPanel (#61)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("R1: current HP is a button; typing a value and Enter saves and audits it", async () => {
    const { onRefresh } = setup();
    await userEvent.click(screen.getByRole("button", { name: "Current HP: 12. Edit" }));
    const box = screen.getByRole("spinbutton", { name: "Current HP" });
    expect(box).toHaveFocus();
    await userEvent.clear(box);
    await userEvent.type(box, "20{Enter}");
    expect(fx.update).toHaveBeenCalledWith({ hp_current: 20 });
    expect(fx.audit).toHaveBeenCalledWith("c1", "u1", "hp_current", "12", "20");
    await vi.waitFor(() => {
      expect(onRefresh).toHaveBeenCalled();
    });
  });

  it("R1: Escape puts the value back and saves nothing", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Max HP: 28. Edit" }));
    await userEvent.type(
      screen.getByRole("spinbutton", { name: "Max HP" }),
      "5{Escape}",
    );
    expect(fx.update).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Max HP: 28. Edit" }),
    ).toBeInTheDocument();
  });

  it("R2: a new value from the server shows without a reload", () => {
    const { rerender } = setup();
    rerender({
      hp_current: 7,
      hp_temp: 4,
      hit_dice_current: 1,
      death_save_failures: 2,
    });
    expect(
      screen.getByRole("button", { name: "Current HP: 7. Edit" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Temporary HP: +4. Edit" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1/3d10")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Death save failure 2" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("R3: a spent Hit Die heals by the roll, capped at max, and saves both", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Use (1d10+2)" }));
    expect(fx.roll).toHaveBeenCalledWith(
      expect.objectContaining({ count: 1, hitDie: 10, conMod: 2 }),
    );
    await vi.waitFor(() => {
      expect(fx.update).toHaveBeenCalledWith({ hp_current: 18, hit_dice_current: 1 });
    });
    expect(
      screen.getByRole("button", { name: "Current HP: 18. Edit" }),
    ).toBeInTheDocument();
  });

  it("R3: death save pips save their count", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Death save success 2" }));
    expect(fx.update).toHaveBeenCalledWith({ death_save_successes: 2 });
  });

  it("R1: someone who can't edit sees values, not buttons", () => {
    render(
      <HPPanel
        character={hero}
        constitutionScore={14}
        isOwn={false}
        canEdit={false}
        onSlotsLongRest={() => Promise.resolve()}
        onRefresh={vi.fn()}
      />,
    );
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Current HP/ })).toBeNull();
  });
});
