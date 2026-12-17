import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { useDmView } from "./useDmView";

const role = vi.hoisted(() => ({ isDM: true }));
vi.mock("@/core/context/CampaignContext", () => ({
  useCampaign: () => ({ isDM: role.isDM }),
}));

function at(path: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
  );
  return renderHook(() => useDmView(), { wrapper }).result.current;
}

/** Plan dm-powers-on-dm-routes; decision 0093. */
describe("useDmView (R1)", () => {
  it("R1: the DM on a DM route acts as the DM", () => {
    role.isDM = true;
    expect(at("/dm/characters/c1")).toBe(true);
    expect(at("/dm/encounters/active")).toBe(true);
  });

  it("R1: the DM on a player route acts as a player", () => {
    role.isDM = true;
    expect(at("/characters/c1")).toBe(false);
    expect(at("/encounter")).toBe(false);
    // Not fooled by a path that only starts with the letters.
    expect(at("/dmx")).toBe(false);
  });

  it("R1: a player is never the DM, whatever the route", () => {
    role.isDM = false;
    expect(at("/dm/characters/c1")).toBe(false);
  });
});
