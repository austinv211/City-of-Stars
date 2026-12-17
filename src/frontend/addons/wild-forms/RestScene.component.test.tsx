import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PortraitTransformation } from "@/addons/sdk";
import { FormPortrait } from "./FormPortrait";
import { RestScenePanel } from "./RestScenePanel";
import wildForms from "./index";

const sdk = vi.hoisted(() => ({
  reduced: false,
  listeners: [] as ((data: unknown) => void)[],
  sent: [] as unknown[][],
}));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  useReducedMotion: () => sdk.reduced,
  useFormNames: () => (key: string) => key,
  useCharacterAddOnData: () => ({ data: { art: {} }, loaded: true, save: vi.fn() }),
  useCampaignAddOnData: () => ({ data: {}, save: vi.fn() }),
  useCampaignSignal: (_c: string, _n: string, on: (data: unknown) => void) => {
    sdk.listeners.push(on);
  },
  readCharacterAddOnData: () => Promise.resolve({ art: {}, restScene: "tea" }),
  sendCampaignSignal: (...args: unknown[]) => {
    sdk.sent.push(args);
  },
}));

/** Another screen's rest, as the campaign channel delivers it. */
function hear(data: unknown) {
  act(() => {
    for (const on of sdk.listeners) on(data);
  });
}

function Sheet({ form = null }: { form?: PortraitTransformation | null }) {
  return (
    <FormPortrait campaignId="c" characterId="x" size="sheet" round transformation={form}>
      <img alt="Isolde" />
    </FormPortrait>
  );
}

/** Plan wild-forms-addon R8; decisions 0065, 0068. */
describe("rest scenes on the portrait (R8)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sdk.reduced = false;
    sdk.listeners = [];
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("R8: a rest plays the scene the character picked, then clears", () => {
    const { container } = render(<Sheet />);
    hear({ characterId: "x", kind: "short", scene: "cat" });
    expect(container.querySelector("[data-rest='cat']")).not.toBeNull();
    expect(container.querySelectorAll("[data-ring]")).toHaveLength(3);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(container.querySelector("[data-rest]")).toBeNull();
  });

  it("R8: another character's rest plays nothing here", () => {
    const { container } = render(<Sheet />);
    hear({ characterId: "someone-else", kind: "short" });
    expect(container.querySelector("[data-rest]")).toBeNull();
  });

  it("R8: a long rest is at night, with a moon, and runs longer", () => {
    const { container } = render(<Sheet />);
    hear({ characterId: "x", kind: "long", scene: "campfire" });
    expect(container.querySelector("[data-moon]")).not.toBeNull();
    expect(container.querySelectorAll("[data-bit]")).toHaveLength(10);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(container.querySelector("[data-rest]")).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(container.querySelector("[data-rest]")).toBeNull();
  });

  it("R8: Skip ends the scene at once", () => {
    const { container } = render(<Sheet />);
    hear({ characterId: "x", kind: "long" });
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(container.querySelector("[data-rest]")).toBeNull();
  });

  it("R5 (sheet-addon-polish, 0089): a painted, opaque backdrop covers the portrait, day or night", () => {
    const { container } = render(<Sheet />);
    for (const kind of ["short", "long"]) {
      hear({ characterId: "x", kind, scene: "cat" });
      const sky = container.querySelector<HTMLElement>("[data-rest-sky]");
      expect(sky?.style.background).toMatch(/gradient/);
      // No colour stop in the sky lets the portrait through.
      expect(sky?.style.background).not.toMatch(/\/\s*0?\.\d/);
      fireEvent.click(screen.getByRole("button", { name: /skip/i }));
    }
  });

  it("R5 (0089): reduced motion draws the backdrop still, still covering", () => {
    sdk.reduced = true;
    const { container } = render(<Sheet />);
    hear({ characterId: "x", kind: "short", scene: "cat" });
    expect(container.querySelector("[data-rest-sky]")).not.toBeNull();
  });

  it("R8: with reduced motion the scene shows still, briefly", () => {
    sdk.reduced = true;
    const { container } = render(<Sheet />);
    hear({ characterId: "x", kind: "long", scene: "campfire" });
    expect(container.querySelectorAll("[data-bit]")).toHaveLength(0);
    // #50: reduced motion cuts every animation to its last, invisible frame,
    // so the veil and emblem must be drawn still, without their fades.
    expect(container.querySelector("[data-rest] svg")).not.toBeNull();
    expect(container.querySelector(".wf-rest-veil, .wf-rest-emblem")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(container.querySelector("[data-rest]")).toBeNull();
  });

  it("R8: screen readers hear how the character rests", () => {
    render(<Sheet />);
    hear({ characterId: "x", kind: "short" });
    expect(screen.getByText("Short rest, by the campfire.")).toBeInTheDocument();
  });

  it("R8: a rest doesn't play over a change of form in progress", () => {
    const { container, rerender } = render(<Sheet />);
    rerender(<Sheet form={{ kind: "wild_shape", form: "wolf" }} />);
    hear({ characterId: "x", kind: "short" });
    expect(container.querySelector("[data-scene]")).not.toBeNull();
    expect(container.querySelector("[data-rest]")).toBeNull();
  });
});

describe("rest scene picker (R8)", () => {
  it("R8: shows the campfire picked until the player chooses another", () => {
    const save = vi.fn(() => Promise.resolve());
    render(
      <RestScenePanel campaignId="c" characterId="x" canEdit data={{ art: {} }} save={save} />,
    );
    expect(screen.getByRole("button", { name: /By the campfire/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: /Curled up like a cat/ }));
    expect(save).toHaveBeenCalledWith({ art: {}, restScene: "cat" });
  });

  it("R8: someone who can't edit the character sees the scene but can't change it", () => {
    render(
      <RestScenePanel
        campaignId="c"
        characterId="x"
        canEdit={false}
        data={{ art: {}, restScene: "song" }}
        save={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /A song by the fire/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: /Tea and a book/ })).toBeDisabled();
  });
});

describe("telling the campaign (R8)", () => {
  it("R8: a rest sends the character's picked scene to the campaign's screens", async () => {
    sdk.sent = [];
    await wildForms.hooks?.onRest?.({ campaignId: "c", characterId: "x", kind: "long", sceneBy: null });
    expect(sdk.sent).toEqual([["c", "rest", { characterId: "x", kind: "long", scene: "tea" }]]);
  });

  it("Crimson Thirst R10: a rest another add-on plays its own scene for sends nothing", async () => {
    sdk.sent = [];
    await wildForms.hooks?.onRest?.({
      campaignId: "c",
      characterId: "x",
      kind: "long",
      sceneBy: "crimson-thirst",
    });
    expect(sdk.sent).toEqual([]);
  });
});
