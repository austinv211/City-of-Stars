import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

interface FakeChannel {
  name: string;
  send: ReturnType<typeof vi.fn>;
  fire: (payload: unknown) => void;
}

const realtime = vi.hoisted(() => ({
  channels: [] as FakeChannel[],
  removed: [] as string[],
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    channel: (name: string) => {
      let handler: (m: { payload: unknown }) => void = () => undefined;
      const ch = {
        name,
        send: vi.fn(() => Promise.resolve("ok")),
        on: (_t: unknown, _f: unknown, h: (m: { payload: unknown }) => void) => {
          handler = h;
          return ch;
        },
        subscribe: () => ch,
        fire: (payload: unknown) => {
          handler({ payload });
        },
      };
      realtime.channels.push(ch);
      return ch;
    },
    removeChannel: (ch: { name: string }) => {
      realtime.removed.push(ch.name);
      return Promise.resolve("ok");
    },
  },
}));

import { sendCampaignSignal, useCampaignSignal } from "./campaignSignal";

/** Plan wild-forms-addon R8; decision 0068. */
describe("campaign signals (R8)", () => {
  beforeEach(() => {
    realtime.removed.length = 0;
  });

  it("R8: listeners on one campaign share one channel and hear other screens", () => {
    const a = vi.fn();
    const b = vi.fn();
    const before = realtime.channels.length;
    const ha = renderHook(() => {
      useCampaignSignal("c1", "rest", a);
    });
    const hb = renderHook(() => {
      useCampaignSignal("c1", "other", b);
    });
    expect(realtime.channels.length - before).toBe(1);
    const ch = realtime.channels[realtime.channels.length - 1];
    expect(ch.name).toBe("addons:c1");
    act(() => {
      ch.fire({ name: "rest", data: { characterId: "x" } });
    });
    expect(a).toHaveBeenCalledWith({ characterId: "x" });
    expect(b).not.toHaveBeenCalled();
    ha.unmount();
    hb.unmount();
    expect(realtime.removed).toContain("addons:c1");
  });

  it("R8: a send reaches this screen at once and goes out to the others", () => {
    const heard = vi.fn();
    const h = renderHook(() => {
      useCampaignSignal("c2", "rest", heard);
    });
    const ch = realtime.channels[realtime.channels.length - 1];
    act(() => {
      sendCampaignSignal("c2", "rest", { characterId: "y" });
    });
    expect(heard).toHaveBeenCalledWith({ characterId: "y" });
    expect(ch.send).toHaveBeenCalledWith({
      type: "broadcast",
      event: "signal",
      payload: { name: "rest", data: { characterId: "y" } },
    });
    h.unmount();
  });

  it("R8: a listener that throws doesn't stop the others", () => {
    const ok = vi.fn();
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const h1 = renderHook(() => {
      useCampaignSignal("c3", "rest", () => {
        throw new Error("boom");
      });
    });
    const h2 = renderHook(() => {
      useCampaignSignal("c3", "rest", ok);
    });
    act(() => {
      sendCampaignSignal("c3", "rest", 1);
    });
    expect(ok).toHaveBeenCalledWith(1);
    h1.unmount();
    h2.unmount();
  });
});
