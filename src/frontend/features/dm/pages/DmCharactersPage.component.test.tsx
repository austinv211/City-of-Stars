import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import DmCharactersPage from "./DmCharactersPage";

const character = (id: string, owner: string, status: string) => ({
  id,
  name: `Hero ${id}`,
  owner_id: owner,
  status,
});

vi.mock("@/core/context/CampaignContext", () => ({
  useCampaign: () => ({ campaign: { id: "camp", name: "The Campaign" } }),
}));
vi.mock("@/features/characters/hooks/useCharacters", () => ({
  useCharacters: () => ({
    loading: false,
    characters: [
      character("d1", "p1", "draft"),
      character("a1", "p1", "active"),
      character("b1", "p1", "backup"),
      character("a2", "p2", "active"),
    ],
  }),
}));
vi.mock("../hooks/useCampaignRoster", () => ({
  useCampaignRoster: () => ({
    loading: false,
    members: [
      { user_id: "p1", display_name: "Ada" },
      { user_id: "p2", display_name: "Bo" },
    ],
  }),
  uniqueMembers: (m: unknown[]) => m,
}));
vi.mock("@/features/characters/components/CharacterCard", () => ({
  CharacterCard: ({ character: c }: { character: { name: string } }) => <p>{c.name}</p>,
}));

/** Plan frenzy-art-and-dm-list R2; decision 0095. */
describe("DmCharactersPage (R2)", () => {
  it("R2: each player's characters sit under Active, Drafts and Backups, in that order", () => {
    render(
      <MemoryRouter>
        <DmCharactersPage />
      </MemoryRouter>,
    );
    const ada = screen.getByRole("region", { name: "Ada" });
    const lines = within(ada)
      .getAllByText(/^(Active|Drafts|Backups|Hero \w+)$/)
      .map((el) => el.textContent);
    expect(lines).toEqual([
      "Active",
      "Hero a1",
      "Drafts",
      "Hero d1",
      "Backups",
      "Hero b1",
    ]);
    const bo = screen.getByRole("region", { name: "Bo" });
    expect(within(bo).queryByText("Drafts")).toBeNull();
    expect(within(bo).getByText("Hero a2")).toBeInTheDocument();
  });
});
