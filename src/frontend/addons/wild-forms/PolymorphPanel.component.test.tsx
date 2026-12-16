import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { blankForm } from "./customForms";
import { PolymorphPanel } from "./PolymorphPanel";

const beast = (key: string, name: string, cr: string, hp: number) => ({
  ...blankForm(key).block,
  key,
  name,
  cr,
  hp,
  type: "Beast",
});

const sdk = vi.hoisted(() => ({
  isDM: false,
  knows: true,
  request: null as null | { details: unknown },
  use: vi.fn(() => Promise.resolve({ status: "requested" })),
}));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  useIsDM: () => sdk.isDM,
  useKnowsSpell: () => sdk.knows,
  useCampaignCharacters: () => [
    { id: "me", name: "Corin", level: 7 },
    { id: "isolde", name: "Isolde", level: 1 },
  ],
  useBeasts: () => [
    beast("cat", "Cat", "0", 2),
    beast("wolf", "Wolf", "1/4", 11),
    beast("giant-toad", "Giant Toad", "1", 39),
    beast("giant-elk", "Giant Elk", "2", 42),
  ],
  useFormNames: () => (key: string) => ({ "giant-toad": "Giant Toad", cat: "Cat" })[key] ?? key,
  useAddOnMechanics: () => ({
    loading: false,
    ability: () => ({ id: "poly" }),
    openRequest: () => sdk.request,
    use: sdk.use,
  }),
}));

function setup(canEdit = true) {
  render(<PolymorphPanel campaignId="c" characterId="me" canEdit={canEdit} />);
}

/** Plan wild-forms-addon R7; decisions 0066, 0069. */
describe("PolymorphPanel (R7)", () => {
  beforeEach(() => {
    sdk.isDM = false;
    sdk.knows = true;
    sdk.request = null;
    sdk.use.mockClear();
  });

  it("R7: only a character with Polymorph among their spells can cast it", () => {
    sdk.knows = false;
    setup();
    expect(screen.queryByRole("button", { name: "Cast Polymorph" })).toBeNull();
  });

  it("R7: the DM can cast it from any sheet", () => {
    sdk.knows = false;
    sdk.isDM = true;
    setup();
    expect(screen.getByRole("button", { name: "Cast Polymorph" })).toBeInTheDocument();
  });

  it("R7: Beasts are limited to the target's level as CR", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Cast Polymorph" }));
    const dialog = screen.getByRole("dialog", { name: "Cast Polymorph" });
    await userEvent.selectOptions(within(dialog).getByLabelText("Target"), "isolde");
    expect(within(dialog).getByRole("button", { name: /^Giant Toad/ })).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: /^Giant Elk/ })).toBeNull();
  });

  it("R7: a player asks the DM with the Beast, its HP and the target", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Cast Polymorph" }));
    const dialog = screen.getByRole("dialog", { name: "Cast Polymorph" });
    await userEvent.selectOptions(within(dialog).getByLabelText("Target"), "me");
    await userEvent.type(within(dialog).getByLabelText("Search Beasts"), "toad");
    await userEvent.click(within(dialog).getByRole("button", { name: /^Giant Toad/ }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Ask the DM" }));
    expect(sdk.use).toHaveBeenCalledWith("polymorph", "me", {
      transformation: { kind: "polymorph", form: "giant-toad", hp: 39 },
      target: "me",
    });
  });

  it("R7: a request waiting on the DM is shown instead of the button", () => {
    sdk.request = {
      details: { transformation: { kind: "polymorph", form: "cat", hp: 2 }, target: "isolde" },
    };
    setup();
    expect(screen.getByText("Waiting for the DM: Polymorph on Isolde as Cat.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cast Polymorph" })).toBeNull();
  });

  it("R7: someone who can't edit the sheet can't cast from it", () => {
    setup(false);
    expect(screen.queryByRole("button", { name: "Cast Polymorph" })).toBeNull();
  });
});
