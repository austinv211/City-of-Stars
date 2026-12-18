import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FrenzyPortrait } from "./FrenzyPortrait";

const sdk = vi.hoisted(() => ({
  frenzy: 0,
  member: true,
  art: null as string | null,
  reduced: false,
}));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  useAddOnMechanics: () => ({
    loading: false,
    // No Hunger meter, so the turn scene (its own tests) stays out of these.
    meter: () => null,
    appliesTo: () => sdk.member,
    value: () => sdk.frenzy,
  }),
  useCharacterAddOnData: () => ({
    data: { art: sdk.art },
    loaded: true,
    save: vi.fn(),
  }),
  useReducedMotion: () => sdk.reduced,
  useCampaignSignal: vi.fn(),
}));

function view() {
  return (
    <FrenzyPortrait
      campaignId="c"
      characterId="me"
      size="sheet"
      round
      transformation={null}
    >
      <img alt="Isolde" src="/isolde.png" />
    </FrenzyPortrait>
  );
}

/** Plan crimson-thirst-addon R9; decisions 0076, 0080. */
describe("FrenzyPortrait", () => {
  beforeEach(() => {
    sdk.frenzy = 0;
    sdk.member = true;
    sdk.art = null;
    sdk.reduced = false;
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("R9: a calm character's portrait is left as it is", () => {
    const { container } = render(view());
    expect(screen.getByAltText("Isolde")).toBeInTheDocument();
    expect(container.querySelector("[data-frenzied]")).toBeNull();
  });

  it("R9: a page that opens on a frenzied character shows the look without the scene", () => {
    sdk.frenzy = 1;
    const { container } = render(view());
    expect(container.querySelector("[data-frenzied]")).not.toBeNull();
    expect(container.querySelector("[data-scene=frenzy]")).toBeNull();
  });

  it("R9: entering frenzy on screen plays the droplet burst once, 1.1 s", () => {
    const { container, rerender } = render(view());
    sdk.frenzy = 1;
    rerender(view());
    const scene = container.querySelector("[data-scene=frenzy]");
    expect(scene).not.toBeNull();
    expect(scene?.querySelectorAll("[data-particle]").length).toBeGreaterThan(8);
    expect(screen.getByText("Frenzied")).toHaveAttribute("role", "status");
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(container.querySelector("[data-scene=frenzy]")).toBeNull();
    expect(container.querySelector("[data-frenzied]")).not.toBeNull();
  });

  it("R9: with reduced motion it's a short fade with no drops", () => {
    sdk.reduced = true;
    const { container, rerender } = render(view());
    sdk.frenzy = 1;
    rerender(view());
    expect(container.querySelector("[data-scene=frenzy]")).not.toBeNull();
    expect(container.querySelectorAll("[data-particle]")).toHaveLength(0);
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(container.querySelector("[data-scene=frenzy]")).toBeNull();
  });

  it("R9: the player's frenzy portrait shows when they have one", () => {
    sdk.frenzy = 1;
    sdk.art = "https://img/frenzy.png";
    render(view());
    expect(screen.getByAltText("Frenzied")).toHaveAttribute(
      "src",
      "https://img/frenzy.png",
    );
  });

  it("R1 (0095): the frenzy picture covers the portrait, with an opaque backing", () => {
    sdk.frenzy = 1;
    sdk.art = "https://img/frenzy.png";
    render(view());
    // A picture with transparency must not show the portrait under it.
    expect(screen.getByAltText("Frenzied").style.background).not.toBe("");
  });
});
