import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MeterSegments } from "./MeterSegments";

describe("MeterSegments", () => {
  it("R2: draws one segment per point, filled up to the value", () => {
    const { container } = render(
      <MeterSegments
        label="Will of the Void"
        value={3}
        min={0}
        max={5}
        color="indigo"
      />,
    );
    const segs = container.querySelectorAll("[data-segment]");
    expect(segs).toHaveLength(5);
    expect(container.querySelectorAll("[data-segment='on']")).toHaveLength(3);
  });

  it("R2: ranges over 20 draw as one track", () => {
    const { container } = render(
      <MeterSegments label="Hunger" value={30} min={0} max={40} color="rose" />,
    );
    expect(container.querySelectorAll("[data-segment]")).toHaveLength(0);
    expect(container.querySelector<HTMLElement>("[data-track-fill]")?.style.width).toBe(
      "75%",
    );
  });

  it("R2: the palette colour is used", () => {
    const { container } = render(
      <MeterSegments label="Heat" value={1} min={0} max={3} color="copper" />,
    );
    expect(container.firstElementChild?.getAttribute("style")).toContain(
      "var(--meter-copper)",
    );
  });

  it("R2: screen readers get the name and value", () => {
    render(
      <MeterSegments
        label="Void Alignment"
        value={4}
        min={0}
        max={10}
        color="indigo"
      />,
    );
    const m = screen.getByRole("meter", { name: "Void Alignment" });
    expect(m).toHaveAttribute("aria-valuenow", "4");
    expect(m).toHaveAttribute("aria-valuemax", "10");
    expect(m).toHaveAttribute("aria-valuetext", "4 of 10");
  });
});
