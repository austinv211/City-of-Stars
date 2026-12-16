import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { AbilityRequest, Notice } from "@/core/lib/mechanics";
import { RequestsList } from "./RequestsList";

const request: AbilityRequest = {
  id: "r1",
  campaign_id: "c",
  ability_id: "jump",
  character_id: "dana",
  requested_by: "u",
  status: "open",
  created_at: "",
  answered_at: null,
  answered_by: null,
  details: null,
};
const notice: Notice = {
  id: "n1",
  campaign_id: "c",
  character_id: "dana",
  message: "Dana Cortez loses control for 1 turn, then WIS check or Unconscious",
  seen: false,
  created_at: "",
};
const names = {
  ability: (id: string) => (id === "jump" ? "Jump-Cut" : "an ability"),
  character: (id: string | null) => (id === "dana" ? "Dana Cortez" : "Someone"),
};

describe("RequestsList", () => {
  it("R7: the DM approves or declines each request in one tap", async () => {
    const onAnswer = vi.fn(() => Promise.resolve());
    render(
      <RequestsList
        isDM
        requests={[request]}
        notices={[]}
        names={names}
        onAnswer={onAnswer}
        onDismiss={vi.fn()}
      />,
    );
    expect(screen.getByText("Dana Cortez wants to use Jump-Cut")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Approve Jump-Cut for Dana Cortez" }),
    );
    expect(onAnswer).toHaveBeenCalledWith("r1", true);
    await userEvent.click(
      screen.getByRole("button", { name: "Decline Jump-Cut for Dana Cortez" }),
    );
    expect(onAnswer).toHaveBeenCalledWith("r1", false);
  });

  it("Wild Forms R6: a request to take a form says which form", () => {
    render(
      <RequestsList
        isDM
        requests={[
          {
            ...request,
            details: { transformation: { kind: "ultimate", form: "owlbear" } },
          },
        ]}
        notices={[]}
        names={{ ...names, form: (key) => (key === "owlbear" ? "Owlbear" : key) }}
        onAnswer={vi.fn()}
        onDismiss={vi.fn()}
      />,
    );
    expect(
      screen.getByText("Dana Cortez wants to use Jump-Cut as Owlbear"),
    ).toBeInTheDocument();
  });

  it("R5: trigger notices are shown to the DM and can be dismissed", async () => {
    const onDismiss = vi.fn();
    render(
      <RequestsList
        isDM
        requests={[]}
        notices={[notice]}
        names={names}
        onAnswer={vi.fn()}
        onDismiss={onDismiss}
      />,
    );
    expect(screen.getByText(/loses control for 1 turn/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledWith("n1");
  });

  it("R7: a player sees their requests waiting, with nothing to answer", () => {
    render(
      <RequestsList
        isDM={false}
        requests={[request]}
        notices={[]}
        names={names}
        onAnswer={vi.fn()}
        onDismiss={vi.fn()}
      />,
    );
    expect(
      screen.getByText("Jump-Cut for Dana Cortez: waiting for the DM"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Approve/ })).toBeNull();
  });

  it("R7: says so when nothing is waiting", () => {
    render(
      <RequestsList
        isDM
        requests={[]}
        notices={[]}
        names={names}
        onAnswer={vi.fn()}
        onDismiss={vi.fn()}
      />,
    );
    expect(screen.getByText("Nothing is waiting.")).toBeInTheDocument();
  });

  it("R20: a notice about a character offers to request a roll from them", async () => {
    const onRequestRoll = vi.fn();
    render(
      <RequestsList
        isDM
        requests={[]}
        notices={[notice]}
        names={names}
        onAnswer={vi.fn()}
        onDismiss={vi.fn()}
        onRequestRoll={onRequestRoll}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Request a roll from Dana Cortez" }),
    );
    expect(onRequestRoll).toHaveBeenCalledWith(notice);
  });
});

describe("RequestsList for Crimson Thirst", () => {
  it("Crimson Thirst R5: a feed request shows the database's summary of the victim", () => {
    render(
      <RequestsList
        isDM
        requests={[
          { ...request, details: { participant: "p", summary: "on Bandit (Medium, up to 2 Hunger)" } },
        ]}
        notices={[]}
        names={{ ...names, ability: () => "Feed" }}
        onAnswer={vi.fn()}
        onDismiss={vi.fn()}
      />,
    );
    expect(
      screen.getByText("Dana Cortez wants to use Feed on Bandit (Medium, up to 2 Hunger)"),
    ).toBeInTheDocument();
  });
});

describe("RequestsList for Wild Forms", () => {
  it("Wild Forms R7: a Polymorph request names its target, form and Temporary HP", () => {
    render(
      <RequestsList
        isDM
        requests={[
          {
            ...request,
            details: {
              transformation: { kind: "polymorph", form: "giant-toad", hp: 39 },
              target: "corin",
            },
          },
        ]}
        notices={[]}
        names={{
          ability: () => "Polymorph",
          character: (id) => (id === "corin" ? "Corin" : "Dana Cortez"),
          form: (key) => (key === "giant-toad" ? "Giant Toad" : key),
        }}
        onAnswer={vi.fn()}
        onDismiss={vi.fn()}
      />,
    );
    expect(
      screen.getByText(
        "Dana Cortez wants to use Polymorph on Corin as Giant Toad (39 Temporary HP)",
      ),
    ).toBeInTheDocument();
  });
});
