import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { blankForm, formFrom, type CampaignForms } from "./customForms";
import { CampaignFormsPanel } from "./CampaignFormsPanel";

const elk = {
  ...blankForm("x").block,
  key: "elk",
  name: "Elk",
  size: "Large",
  cr: "1/4",
  ac: 10,
  hp: 11,
  speed: "50 ft.",
  walkSpeed: 50,
  actions: [{ name: "Ram", desc: "Melee Attack Roll: +5." }],
};

const sdk = vi.hoisted(() => ({
  data: {},
  save: vi.fn((_next: unknown) => Promise.resolve()),
}));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  useCampaignAddOnData: () => ({ data: sdk.data, save: sdk.save }),
  useBeasts: () => [elk],
  useCampaignDruids: () => [
    { id: "isolde", name: "Isolde", level: 3 },
    { id: "corin", name: "Corin", level: 8 },
  ],
}));

const saved = () => sdk.save.mock.calls.at(-1)?.[0] as CampaignForms;

async function newFormFromElk() {
  await userEvent.click(screen.getByRole("button", { name: "New form" }));
  const dialog = screen.getByRole("dialog");
  await userEvent.selectOptions(within(dialog).getByLabelText("Starts from"), "elk");
  return dialog;
}

/** Plan wild-forms-addon R4; decisions 0062–0064. */
describe("CampaignFormsPanel (R4)", () => {
  beforeEach(() => {
    sdk.data = {};
    sdk.save.mockClear();
  });

  it("R4: the DM starts from a Beast, renames it, grants a Druid and saves", async () => {
    render(<CampaignFormsPanel campaignId="c" isDM />);
    const dialog = await newFormFromElk();
    const name = within(dialog).getByLabelText("Name");
    await userEvent.clear(name);
    await userEvent.type(name, "Moonlit Stag");
    expect(within(dialog).getByLabelText("HP")).toHaveValue("11");
    await userEvent.click(within(dialog).getByRole("checkbox", { name: /Isolde/ }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Save form" }));
    const form = saved().forms[0];
    expect(form).toMatchObject({ kind: "form", from: "elk", granted: ["isolde"] });
    expect(form.block).toMatchObject({ name: "Moonlit Stag", hp: 11 });
    expect(form.block.actions[0].name).toBe("Ram");
  });

  it("R4: a fly speed beyond a granted Druid's level warns, and still saves", async () => {
    render(<CampaignFormsPanel campaignId="c" isDM />);
    const dialog = await newFormFromElk();
    await userEvent.clear(within(dialog).getByLabelText("Fly"));
    await userEvent.type(within(dialog).getByLabelText("Fly"), "30");
    await userEvent.click(within(dialog).getByRole("checkbox", { name: /Isolde/ }));
    expect(
      within(dialog).getByText(
        "Druids can only fly in Wild Shape from level 8. Isolde is level 3.",
      ),
    ).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Save form" }));
    expect(saved().forms[0].block.speed).toBe("50 ft., Fly 30 ft.");
  });

  it("R4: an ultimate full form has no Wild Shape limits", async () => {
    render(<CampaignFormsPanel campaignId="c" isDM />);
    const dialog = await newFormFromElk();
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Ultimate, full form" }),
    );
    await userEvent.clear(within(dialog).getByLabelText("CR"));
    await userEvent.type(within(dialog).getByLabelText("CR"), "3");
    await userEvent.click(within(dialog).getByRole("checkbox", { name: /Isolde/ }));
    expect(within(dialog).queryByText(/can take forms up to/)).toBeNull();
    await userEvent.click(within(dialog).getByRole("button", { name: "Save form" }));
    expect(saved().forms[0]).toMatchObject({ kind: "ultimate", block: { cr: "3" } });
  });

  it("R4: a number out of range is refused, saying why", async () => {
    render(<CampaignFormsPanel campaignId="c" isDM />);
    const dialog = await newFormFromElk();
    await userEvent.clear(within(dialog).getByLabelText("AC"));
    await userEvent.click(within(dialog).getByRole("button", { name: "Save form" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "AC is a whole number from 1 to 30.",
    );
    expect(sdk.save).not.toHaveBeenCalled();
  });

  it("R4: the DM adds a trait of their own", async () => {
    render(<CampaignFormsPanel campaignId="c" isDM />);
    const dialog = await newFormFromElk();
    await userEvent.type(within(dialog).getByLabelText("Trait name"), "Moonlit Coat");
    await userEvent.type(
      within(dialog).getByLabelText("What it does"),
      "Sheds dim light in a 10 ft radius.",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Add trait" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Save form" }));
    expect(saved().forms[0].block.traits).toEqual([
      { name: "Moonlit Coat", desc: "Sheds dim light in a 10 ft radius." },
    ]);
  });

  it("R4: editing a saved form replaces it", async () => {
    sdk.data = {
      forms: [{ ...formFrom("stag", elk), granted: ["isolde"] }],
      hidden: [],
    };
    render(<CampaignFormsPanel campaignId="c" isDM />);
    expect(screen.getByText("From Elk · CR 1/4 · Isolde")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Edit Elk" }));
    const hp = within(screen.getByRole("dialog")).getByLabelText("HP");
    await userEvent.clear(hp);
    await userEvent.type(hp, "15");
    await userEvent.click(screen.getByRole("button", { name: "Save form" }));
    expect(saved().forms).toHaveLength(1);
    expect(saved().forms[0].block.hp).toBe(15);
  });

  it("R4: the DM deletes a form they made", async () => {
    sdk.data = { forms: [formFrom("stag", elk)], hidden: ["owlbear"] };
    render(<CampaignFormsPanel campaignId="c" isDM />);
    await userEvent.click(screen.getByRole("button", { name: "Edit Elk" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete form" }));
    expect(saved()).toEqual({ forms: [], hidden: ["owlbear"] });
  });

  it("R4: the DM hides a preset from the campaign (decision 0063)", async () => {
    render(<CampaignFormsPanel campaignId="c" isDM />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Offer Owlbear" }));
    expect(saved().hidden).toEqual(["owlbear"]);
  });

  it("R4: players don't see the editor", () => {
    const { container } = render(<CampaignFormsPanel campaignId="c" isDM={false} />);
    expect(container).toBeEmptyDOMElement();
  });
});
