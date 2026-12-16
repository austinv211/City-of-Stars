import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CoffinRest } from "./CoffinRest";

const sdk = vi.hoisted(() => ({
  reduced: false,
  listeners: [] as { name: string; on: (data: unknown) => void }[],
}));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  useReducedMotion: () => sdk.reduced,
  useCampaignSignal: (_c: string, name: string, on: (data: unknown) => void) => {
    sdk.listeners.push({ name, on });
  },
}));

/** A rest on another screen, as the campaign channel delivers it. */
function hear(name: string, data: unknown) {
  act(() => {
    for (const l of sdk.listeners) if (l.name === name) l.on(data);
  });
}

const coffin = (container: HTMLElement) => container.querySelector('[data-rest="coffin"]');

/** Plan crimson-thirst-addon R10; decisions 0084, 0085. */
describe("CoffinRest", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sdk.reduced = false;
    sdk.listeners = [];
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("R10: the vampire's long rest closes the lid for 3.2 s, then clears", () => {
    const { container } = render(<CoffinRest campaignId="c" characterId="me" size="sheet" round />);
    expect(coffin(container)).toBeNull();
    hear("coffin", { characterId: "me" });
    expect(coffin(container)).not.toBeNull();
    expect(container.querySelector("[data-lid]")).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(3100);
    });
    expect(coffin(container)).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(coffin(container)).toBeNull();
  });

  it("R10: another character's rest, or a malformed signal, plays nothing", () => {
    const { container } = render(<CoffinRest campaignId="c" characterId="me" size="sheet" round />);
    hear("coffin", { characterId: "someone else" });
    hear("coffin", "me");
    expect(coffin(container)).toBeNull();
  });

  it("R10: a tap on the portrait skips it", () => {
    const { container } = render(<CoffinRest campaignId="c" characterId="me" size="card" round />);
    hear("coffin", { characterId: "me" });
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(coffin(container)).toBeNull();
  });

  it("R10: with reduced motion only the rose fades in and out, in 0.9 s", () => {
    sdk.reduced = true;
    const { container } = render(<CoffinRest campaignId="c" characterId="me" size="sheet" round />);
    hear("coffin", { characterId: "me" });
    expect(container.querySelector("[data-lid]")).toBeNull();
    expect(container.querySelector("[data-rose]")).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(coffin(container)).toBeNull();
  });

  it("R10, R12: screen readers hear the rest on the sheet", () => {
    render(<CoffinRest campaignId="c" characterId="me" size="sheet" round />);
    hear("coffin", { characterId: "me" });
    expect(screen.getByRole("status")).toHaveTextContent("Long rest, in the coffin.");
  });
});
