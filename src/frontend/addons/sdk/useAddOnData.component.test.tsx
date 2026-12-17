import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { useCharacterAddOnData } from "./useAddOnData";

const api = vi.hoisted(() => ({
  fetchCharacterAddOnData: vi.fn(),
  saveCharacterAddOnData: vi.fn(),
}));
vi.mock("@/core/lib/addonsApi", () => api);

interface Data {
  art: Record<string, string>;
  unlocked?: string[];
}
const addon = { id: "wild-forms", version: 1 };
const EMPTY: Data = { art: {} };

/** One part of an add-on on the sheet: shows the data, saves one field. */
function Part({ name, change }: { name: string; change: (d: Data) => Data }) {
  const { data, save } = useCharacterAddOnData<Data>(addon, "c1", EMPTY);
  return (
    <button type="button" onClick={() => void save(change(data))}>
      {name}: {JSON.stringify(data)}
    </button>
  );
}

describe("useCharacterAddOnData", () => {
  beforeEach(() => {
    api.fetchCharacterAddOnData.mockResolvedValue({ data: { art: {} }, data_version: 1 });
    api.saveCharacterAddOnData.mockResolvedValue(undefined);
  });

  it("R2: two parts of one add-on see each other's saves and never overwrite them", async () => {
    render(
      <>
        <Part name="top" change={(d) => ({ ...d, unlocked: ["owlbear"] })} />
        <Part name="bottom" change={(d) => ({ ...d, art: { wolf: "w.png" } })} />
      </>,
    );
    await waitFor(() => expect(screen.getByText(/^bottom:/)).toBeInTheDocument());

    act(() => screen.getByText(/^top:/).click());
    expect(screen.getByText(/^bottom:/).textContent).toContain("owlbear");

    act(() => screen.getByText(/^bottom:/).click());
    expect(api.saveCharacterAddOnData).toHaveBeenLastCalledWith(
      "c1",
      "wild-forms",
      { art: { wolf: "w.png" }, unlocked: ["owlbear"] },
      1,
    );
  });
});
