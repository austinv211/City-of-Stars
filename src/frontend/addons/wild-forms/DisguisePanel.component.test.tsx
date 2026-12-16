import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DisguisePanel } from "./DisguisePanel";

const sdk = vi.hoisted(() => ({
  transformation: null as null | { kind: string; form: string },
  setDisguise: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  useCharacterBasics: () => ({
    level: 3,
    walkSpeed: 30,
    wisdomMod: 0,
    proficiency: 2,
    transformation: sdk.transformation,
  }),
  setDisguise: sdk.setDisguise,
}));

function setup(canEdit = true) {
  render(<DisguisePanel campaignId="c" characterId="me" canEdit={canEdit} />);
}

/** Plan wild-forms-addon R7; decision 0070. */
describe("DisguisePanel (R7)", () => {
  beforeEach(() => {
    sdk.transformation = null;
    sdk.setDisguise.mockClear();
  });

  it("R7: puts on a disguise by name, with no picture needed", async () => {
    setup();
    await userEvent.type(screen.getByLabelText("Name others see"), "Old Wen");
    await userEvent.click(screen.getByRole("button", { name: "Put it on" }));
    expect(sdk.setDisguise).toHaveBeenCalledWith("me", { name: "Old Wen" });
  });

  it("R7: a disguise needs a name", () => {
    setup();
    expect(screen.getByRole("button", { name: "Put it on" })).toBeDisabled();
  });

  it("R7: while disguised, shows it and drops it", async () => {
    sdk.transformation = { kind: "disguise", form: "Old Wen" };
    setup();
    expect(screen.getByText("Disguised as Old Wen")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Drop the disguise" }));
    expect(sdk.setDisguise).toHaveBeenCalledWith("me", null);
  });

  it("R7: someone who can't edit the sheet sees the disguise but can't change it", () => {
    sdk.transformation = { kind: "disguise", form: "Old Wen" };
    setup(false);
    expect(screen.getByText("Disguised as Old Wen")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Drop the disguise" })).toBeNull();
  });

  it("R7: in another form, it won't replace it with a disguise (one at a time)", () => {
    sdk.transformation = { kind: "wild_shape", form: "wolf" };
    setup();
    expect(screen.queryByRole("button", { name: "Put it on" })).toBeNull();
    expect(screen.getByText(/Return to normal first/)).toBeInTheDocument();
  });
});
