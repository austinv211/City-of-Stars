import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AddOnsPage from "./AddOnsPage";

const fx = vi.hoisted(() => ({
  loading: true,
  reload: vi.fn(),
  save: vi.fn(() => Promise.resolve()),
}));

const listing = { id: "demo", name: "Demo", status: "available" };
const module = {
  id: "demo",
  settings: [],
  slots: {
    settings: ({ onChange }: { onChange: (s: Record<string, unknown>) => void }) => (
      <button type="button" onClick={() => onChange({ x: true })}>
        Change setting
      </button>
    ),
  },
};

vi.mock("@/core/context/CampaignContext", () => ({
  useCampaign: () => ({ campaign: { id: "camp" } }),
}));
vi.mock("@/core/addons/addOnsState", () => ({
  useAddOnRegistry: () => [{ listing }],
  useCurrentAddOns: () => ({
    loading: fx.loading,
    reload: fx.reload,
    rows: fx.loading ? [] : [{ addon_id: "demo", enabled: true, settings: {} }],
    modules: fx.loading ? [] : [module],
    paused: [],
  }),
}));
vi.mock("@/core/addons/AddOnSlot", async (original) => ({
  ...(await original<typeof import("@/core/addons/AddOnSlot")>()),
  AddOnSlot: () => null,
}));
vi.mock("@/core/lib/addonsApi", async (original) => ({
  ...(await original<typeof import("@/core/lib/addonsApi")>()),
  saveAddOnSettings: fx.save,
}));
vi.mock("@/core/components/addons/AddOnCard", () => ({
  AddOnCard: (p: { on: boolean; busy?: boolean; onOpen: () => void }) => (
    <>
      <button
        type="button"
        role="switch"
        aria-checked={p.on}
        aria-label="Demo"
        disabled={p.busy}
      />
      <button type="button" onClick={p.onOpen}>
        Open Demo
      </button>
    </>
  ),
}));
vi.mock("@/core/components/addons/AddOnDetail", () => ({
  AddOnDetail: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

/** Plan addon-encounter-polish (#55, #56); decision 0096. */
describe("AddOnsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("R1: the switches wait, disabled, until the add-on rows load", () => {
    fx.loading = true;
    const { rerender } = render(<AddOnsPage />);
    expect(screen.getByRole("switch", { name: "Demo" })).toBeDisabled();
    fx.loading = false;
    rerender(<AddOnsPage />);
    expect(screen.getByRole("switch", { name: "Demo" })).toBeEnabled();
  });

  it("R2: a saved setting reloads the rows", async () => {
    fx.loading = false;
    render(<AddOnsPage />);
    await userEvent.click(screen.getByRole("button", { name: "Open Demo" }));
    await userEvent.click(screen.getByRole("button", { name: "Change setting" }));
    expect(fx.save).toHaveBeenCalledWith("camp", "demo", { x: true });
    await vi.waitFor(() => {
      expect(fx.reload).toHaveBeenCalled();
    });
  });
});
