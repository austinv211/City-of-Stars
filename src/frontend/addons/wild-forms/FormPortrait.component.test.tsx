import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PortraitTransformation } from "@/addons/sdk";
import { FormPortrait } from "./FormPortrait";

const sdk = vi.hoisted(() => ({
  reduced: false,
  art: {},
}));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  useReducedMotion: () => sdk.reduced,
  useFormNames: () => (key: string) =>
    ({
      wolf: "Wolf",
      owlbear: "Owlbear",
      "hybrid:giant-spider": "Giant Spider hybrid",
    })[key] ?? key,
  useCharacterAddOnData: () => ({
    data: { art: sdk.art },
    loaded: true,
    save: vi.fn(),
  }),
  useCampaignAddOnData: () => ({ data: {}, save: vi.fn() }),
}));

const wolf: PortraitTransformation = { kind: "wild_shape", form: "wolf" };

function Sheet({ form }: { form: PortraitTransformation | null }) {
  return (
    <FormPortrait
      campaignId="c"
      characterId="x"
      size="sheet"
      round
      transformation={form}
    >
      <img alt="Isolde" />
    </FormPortrait>
  );
}

/** Plan wild-forms-addon R2, R3; decisions 0056, 0057. */
describe("FormPortrait (R2, R3)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sdk.reduced = false;
    sdk.art = {};
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("R3: in a form with no picture, the form's group icon shows, named", () => {
    render(<Sheet form={wolf} />);
    expect(screen.getByRole("img", { name: "Wolf" })).toHaveAttribute(
      "data-group",
      "Canine",
    );
  });

  it("R3: a picture the player set for the form wins over the icon", () => {
    sdk.art = { wolf: "https://example.test/wolf.png" };
    render(<Sheet form={wolf} />);
    expect(screen.getByRole("img", { name: "Wolf" })).toHaveAttribute(
      "src",
      "https://example.test/wolf.png",
    );
  });

  it("R2: a page that opens in a form shows it without the scene", () => {
    const { container } = render(<Sheet form={wolf} />);
    expect(container.querySelector("[data-scene]")).toBeNull();
  });

  it("R2: changing form plays the leaf burst, then settles", () => {
    const { container, rerender } = render(<Sheet form={null} />);
    rerender(<Sheet form={wolf} />);
    expect(container.querySelector("[data-scene]")).not.toBeNull();
    expect(container.querySelectorAll("[data-leaf]")).toHaveLength(18);
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(container.querySelector("[data-scene]")).toBeNull();
    expect(screen.getByRole("img", { name: "Wolf" })).toBeInTheDocument();
  });

  it("R2: Skip ends the scene at once", () => {
    const { container, rerender } = render(<Sheet form={null} />);
    rerender(<Sheet form={wolf} />);
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(container.querySelector("[data-scene]")).toBeNull();
  });

  it("R2: with reduced motion there are no leaves, only a short fade", () => {
    sdk.reduced = true;
    const { container, rerender } = render(<Sheet form={null} />);
    rerender(<Sheet form={wolf} />);
    expect(container.querySelectorAll("[data-leaf]")).toHaveLength(0);
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(container.querySelector("[data-scene]")).toBeNull();
  });

  it("R2: screen readers hear the change, both ways", () => {
    const { rerender } = render(<Sheet form={null} />);
    rerender(<Sheet form={wolf} />);
    expect(screen.getByRole("status")).toHaveTextContent("Now a Wolf");
    rerender(<Sheet form={null} />);
    expect(screen.getByRole("status")).toHaveTextContent("Back to normal");
  });

  it("R2: the announcement reads naturally for a form starting with a vowel", () => {
    const { rerender } = render(<Sheet form={null} />);
    rerender(<Sheet form={{ kind: "wild_shape", form: "elk" }} />);
    expect(screen.getByRole("status")).toHaveTextContent("Now an elk");
  });

  it("R6: an ultimate form wears the gold crest around its emblem", () => {
    render(<Sheet form={{ kind: "ultimate", form: "owlbear" }} />);
    const face = screen.getByRole("img", { name: "Owlbear" });
    expect(face).toHaveAttribute("data-crest", "owlbear");
  });

  it("R6: a hybrid keeps the character's portrait, with the creature's sigil", () => {
    render(<Sheet form={{ kind: "ultimate", form: "hybrid:giant-spider" }} />);
    expect(screen.getByRole("img", { name: "Isolde" })).toBeVisible();
    expect(screen.getByRole("img", { name: "Giant Spider hybrid" })).toHaveAttribute(
      "data-sigil",
      "Spider",
    );
  });

  it("R6: becoming an ultimate form plays the longer gold scene", () => {
    const { container, rerender } = render(<Sheet form={null} />);
    rerender(<Sheet form={{ kind: "ultimate", form: "owlbear" }} />);
    expect(container.querySelector("[data-scene='ultimate']")).toHaveClass("wf-gold");
    expect(container.querySelector("[data-flare]")).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(container.querySelector("[data-scene]")).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(container.querySelector("[data-scene]")).toBeNull();
  });

  it("R2: without a form, the app's portrait shows as it is", () => {
    render(<Sheet form={null} />);
    expect(screen.getByRole("img", { name: "Isolde" })).toBeVisible();
    // The live region is there from the start, so a later change is read.
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});

describe("FormPortrait: Polymorph and disguises (R7)", () => {
  it("R7: a disguise shows its initials with a mask, and plays no scene", () => {
    const { container, rerender } = render(<Sheet form={null} />);
    rerender(<Sheet form={{ kind: "disguise", form: "Old Wen" }} />);
    expect(screen.getByRole("img", { name: "Disguised as Old Wen" })).toHaveTextContent("OW");
    expect(container.querySelector("[data-disguise]")).not.toBeNull();
    expect(container.querySelector("[data-scene]")).toBeNull();
  });

  it("R7: a disguise's picture replaces the portrait", () => {
    render(
      <Sheet form={{ kind: "disguise", form: "Old Wen", art: "https://example.test/wen.png" }} />,
    );
    expect(screen.getByRole("img", { name: "Disguised as Old Wen" })).toHaveAttribute(
      "src",
      "https://example.test/wen.png",
    );
  });

  it("R7: becoming a Beast by Polymorph plays the burst in arcane violets", () => {
    const { container, rerender } = render(<Sheet form={null} />);
    rerender(<Sheet form={{ kind: "polymorph", form: "wolf" }} />);
    const fills = [...container.querySelectorAll("[data-leaf] path:first-child")].map((p) =>
      p.getAttribute("fill"),
    );
    expect(fills.length).toBeGreaterThan(0);
    expect(fills.every((f) => f?.includes(" 290)") || f?.includes(" 300)") || f?.includes(" 310)"))).toBe(true);
  });
});
