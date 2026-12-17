import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TurnScene } from "./TurnScene";

const sdk = vi.hoisted(() => ({
  loading: false,
  installed: true,
  member: false,
  reduced: false,
}));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  useAddOnMechanics: () => ({
    loading: sdk.loading,
    meter: () => (sdk.installed ? { id: "m" } : null),
    appliesTo: () => sdk.installed && sdk.member,
  }),
  useReducedMotion: () => sdk.reduced,
}));

const view = (size: "sheet" | "card" = "sheet") => (
  <TurnScene campaignId="c" characterId="me" size={size} round />
);
const scene = (c: HTMLElement) =>
  c.querySelector("[data-scene]")?.getAttribute("data-scene");

/** Plan turned-cured-scenes; decision 0094. */
describe("TurnScene", () => {
  beforeEach(() => {
    Object.assign(sdk, {
      loading: false,
      installed: true,
      member: false,
      reduced: false,
    });
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("R1: turned on screen, the turning scene plays once for 1.6 s", () => {
    const { container, rerender } = render(view());
    sdk.member = true;
    rerender(view());
    expect(scene(container)).toBe("turned");
    expect(screen.getByText("Turned")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Turned into a vampire");
    act(() => {
      vi.advanceTimersByTime(1600);
    });
    expect(scene(container)).toBeUndefined();
  });

  it("R2: a vampire's portrait keeps a crimson cast; a human's has none", () => {
    sdk.member = true;
    const { container, rerender } = render(view("card"));
    expect(container.querySelector("[data-vampire-cast]")).not.toBeNull();
    sdk.member = false;
    rerender(view("card"));
    act(() => {
      vi.advanceTimersByTime(1600);
    });
    expect(container.querySelector("[data-vampire-cast]")).toBeNull();
  });

  it("R3: cured on screen, the dawn scene plays once for 1.6 s", () => {
    sdk.member = true;
    const { container, rerender } = render(view());
    sdk.member = false;
    rerender(view());
    expect(scene(container)).toBe("cured");
    expect(screen.getByRole("status")).toHaveTextContent("Cured");
    act(() => {
      vi.advanceTimersByTime(1600);
    });
    expect(scene(container)).toBeUndefined();
  });

  it("R4: a page that opens on a vampire plays nothing, even once the mechanics load", () => {
    sdk.loading = true;
    sdk.installed = false;
    const { container, rerender } = render(view());
    Object.assign(sdk, { loading: false, installed: true, member: true });
    rerender(view());
    expect(scene(container)).toBeUndefined();
    expect(container.querySelector("[data-vampire-cast]")).not.toBeNull();
  });

  it("R4: switching the add-on off is no cure", () => {
    sdk.member = true;
    const { container, rerender } = render(view());
    sdk.installed = false;
    rerender(view());
    expect(scene(container)).toBeUndefined();
  });

  it("R5: with reduced motion it's a 150 ms fade", () => {
    sdk.reduced = true;
    const { container, rerender } = render(view());
    sdk.member = true;
    rerender(view());
    expect(scene(container)).toBe("turned");
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(scene(container)).toBeUndefined();
  });
});
