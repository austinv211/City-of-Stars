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
/** The store outlives a render, so each test reads its own character. */
let character = 0;

function Part({ name, change }: { name: string; change: (d: Data) => Data }) {
  const { data, save } = useCharacterAddOnData<Data>(addon, `c${String(character)}`, EMPTY);
  return (
    <button type="button" onClick={() => void save(change(data))}>
      {name}: {JSON.stringify(data)}
    </button>
  );
}

describe("useCharacterAddOnData", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    character += 1;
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
      `c${String(character)}`,
      "wild-forms",
      { art: { wolf: "w.png" }, unlocked: ["owlbear"] },
      1,
    );
  });

  it("R2: a part that mounts later reads afresh, and every part sees it", async () => {
    api.fetchCharacterAddOnData.mockResolvedValueOnce(null);
    const { rerender } = render(<Part name="top" change={(d) => d} />);
    await waitFor(() => expect(api.fetchCharacterAddOnData).toHaveBeenCalledTimes(1));
    api.fetchCharacterAddOnData.mockResolvedValueOnce({
      data: { art: {}, unlocked: ["owlbear"] },
      data_version: 1,
    });
    rerender(
      <>
        <Part name="top" change={(d) => d} />
        <Part name="bottom" change={(d) => d} />
      </>,
    );
    await waitFor(() => expect(screen.getByText(/^top:/).textContent).toContain("owlbear"));
  });

  it("R2: a read that started before a save doesn't undo it", async () => {
    let answer: (row: unknown) => void = () => undefined;
    api.fetchCharacterAddOnData.mockReturnValueOnce(new Promise((r) => (answer = r)));
    render(<Part name="top" change={(d) => ({ ...d, unlocked: ["owlbear"] })} />);
    act(() => screen.getByText(/^top:/).click());
    act(() => answer({ data: { art: {} }, data_version: 1 }));
    await waitFor(() => expect(api.fetchCharacterAddOnData).toHaveBeenCalled());
    await act(() => Promise.resolve());
    expect(screen.getByText(/^top:/).textContent).toContain("owlbear");
  });
});
