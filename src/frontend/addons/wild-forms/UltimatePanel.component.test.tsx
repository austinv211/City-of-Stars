import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UltimatePanel } from "./UltimatePanel";
import { blankForm, formFrom } from "./customForms";
import type { FormArtData } from "./meta";

const sdk = vi.hoisted(() => ({
  isDM: false,
  className: "Druid",
  evolution: 10,
  request: null as null | { details: unknown },
  transformation: null as null | { kind: string; form: string },
  use: vi.fn(() => Promise.resolve({ status: "requested" })),
  campaign: {},
}));

vi.mock("@/addons/sdk", async (original) => ({
  ...(await original<typeof import("@/addons/sdk")>()),
  useIsDM: () => sdk.isDM,
  useFormNames: () => (key: string) =>
    ({
      owlbear: "Owlbear",
      "green-dragon-wyrmling": "Green Dragon Wyrmling",
      "young-green-dragon": "Young Green Dragon",
      "hybrid:giant-spider": "Giant Spider hybrid",
    })[key] ?? key,
  useCharacterBasics: () => ({
    className: sdk.className,
    level: 11,
    walkSpeed: 30,
    wisdomMod: 4,
    proficiency: 4,
    transformation: sdk.transformation,
  }),
  useCampaignAddOnData: () => ({ data: sdk.campaign, save: vi.fn() }),
  useAddOnMechanics: () => ({
    loading: false,
    meter: () => ({ max_value: 10 }),
    ability: () => ({ id: "ult", requires_value: 10 }),
    value: () => sdk.evolution,
    openRequest: () => sdk.request,
    use: sdk.use,
  }),
}));

const owlbearLike = { ...blankForm("x").block, key: "drake-base", cr: "3" };

function setup(data: FormArtData = { art: {}, unlocked: ["owlbear", "young-dragon"] }) {
  const save = vi.fn(() => Promise.resolve());
  render(
    <UltimatePanel campaignId="c" characterId="me" canEdit data={data} save={save} />,
  );
  return { save };
}

function reset() {
  sdk.isDM = false;
  sdk.className = "Druid";
  sdk.evolution = 10;
  sdk.request = null;
  sdk.transformation = null;
  sdk.campaign = {};
  sdk.use.mockClear();
}

/** Plan wild-forms-addon R6; decisions 0059, 0060, 0061. */
describe("UltimatePanel (R6)", () => {
  beforeEach(reset);

  it("R6: with Evolution full, the player asks the DM for an unlocked form", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Become Owlbear" }));
    expect(sdk.use).toHaveBeenCalledWith("ultimate", "me", {
      transformation: { kind: "ultimate", form: "owlbear" },
    });
  });

  it("R6: the young dragon is asked for at the Druid's level", () => {
    setup();
    expect(
      screen.getByRole("button", { name: "Become Young Green Dragon" }),
    ).toBeInTheDocument();
  });

  it("R6: below full, the forms wait and say how Evolution fills", () => {
    sdk.evolution = 7;
    setup();
    expect(screen.getByRole("button", { name: "Become Owlbear" })).toBeDisabled();
    expect(screen.getByText(/Evolution 7 \/ 10/)).toBeInTheDocument();
  });

  it("R6: while the DM decides, the player sees what's waiting", () => {
    sdk.request = {
      details: { transformation: { kind: "ultimate", form: "owlbear" } },
    };
    setup();
    expect(
      screen.getByText("Waiting for the DM to approve Owlbear."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Become Owlbear" })).toBeDisabled();
  });

  it("R6: from Wild Shape the player can still ask", () => {
    sdk.transformation = { kind: "wild_shape", form: "wolf" };
    setup();
    expect(screen.getByRole("button", { name: "Become Owlbear" })).toBeEnabled();
  });

  it("R6: already in an ultimate form, the forms wait", () => {
    sdk.transformation = { kind: "ultimate", form: "owlbear" };
    setup();
    expect(screen.getByRole("button", { name: "Become Owlbear" })).toBeDisabled();
  });

  it("R6: the DM unlocks a preset, and it stays in the character's data", async () => {
    sdk.isDM = true;
    const { save } = setup({ art: { wolf: "w.png" }, unlocked: [] });
    await userEvent.click(screen.getByRole("checkbox", { name: "Unlock Owlbear" }));
    expect(save).toHaveBeenCalledWith({
      art: { wolf: "w.png" },
      unlocked: ["owlbear"],
    });
  });

  it("R4: a preset the DM hid isn't offered, even if it was unlocked", () => {
    sdk.campaign = { forms: [], hidden: ["owlbear"] };
    setup();
    expect(screen.queryByRole("button", { name: "Become Owlbear" })).toBeNull();
    sdk.isDM = true;
    setup({ art: {}, unlocked: [] });
    expect(screen.queryByRole("checkbox", { name: "Unlock Owlbear" })).toBeNull();
  });

  it("R4: a custom ultimate form granted to the Druid is asked for by its key", async () => {
    const drake = formFrom("drake", { ...owlbearLike, name: "Ember Drake" });
    sdk.campaign = {
      forms: [{ ...drake, kind: "ultimate", granted: ["me"] }],
      hidden: [],
    };
    setup({ art: {} });
    await userEvent.click(screen.getByRole("button", { name: "Become Ember Drake" }));
    expect(sdk.use).toHaveBeenCalledWith("ultimate", "me", {
      transformation: { kind: "ultimate", form: "custom:drake" },
    });
  });

  it("R4: a custom ultimate form granted to someone else isn't offered", () => {
    const drake = formFrom("drake", { ...owlbearLike, name: "Ember Drake" });
    sdk.campaign = { forms: [{ ...drake, kind: "ultimate", granted: ["corin"] }] };
    setup({ art: {} });
    expect(screen.queryByText("Ember Drake")).toBeNull();
  });

  it("R6: as a spider hybrid, the panel lists what the limbs add", () => {
    sdk.transformation = { kind: "ultimate", form: "hybrid:giant-spider" };
    setup({ art: {}, unlocked: ["giant-spider"] });
    const limbs = screen.getByRole("region", { name: "Giant spider limbs" });
    expect(within(limbs).getByText(/Climb 30 ft\./)).toBeInTheDocument();
    expect(
      within(limbs).getByText(/\+8 to hit, 1d8\+4 piercing plus 2d6 poison/),
    ).toBeInTheDocument();
    expect(within(limbs).getByText(/DC 16 Dexterity save/)).toBeInTheDocument();
  });
});

/** Plan sheet-addon-polish R3; decision 0087. */
describe("UltimatePanel for Druids only (R3)", () => {
  beforeEach(reset);

  it("R3 (0087): a character who isn't a Druid sees no ultimate forms, nor does their DM", () => {
    sdk.className = "Fighter";
    sdk.isDM = true;
    const { container } = render(
      <UltimatePanel campaignId="c" characterId="me" canEdit data={{ art: {} }} save={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("R3 (0087): the panel draws Evolution as a bar, since the sheet no longer does", () => {
    sdk.evolution = 4;
    setup();
    expect(screen.getByRole("meter", { name: "Evolution" })).toHaveAttribute("aria-valuenow", "4");
  });

  it("R6, R3 (0087): a Druid with nothing unlocked sees Evolution but no forms", () => {
    sdk.evolution = 3;
    render(
      <UltimatePanel
        campaignId="c"
        characterId="me"
        canEdit
        data={{ art: {} }}
        save={vi.fn()}
      />,
    );
    expect(screen.getByRole("meter", { name: "Evolution" })).toHaveAttribute("aria-valuenow", "3");
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: /^Become/ })).toBeNull();
  });
});
