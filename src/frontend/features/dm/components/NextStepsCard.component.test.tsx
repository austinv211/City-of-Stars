import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { NextStepsCard, type NextStep } from "./NextStepsCard";

/** R18: after creating a campaign, what to do next, until done or dismissed. */

const steps: NextStep[] = [
  {
    id: "invite",
    title: "Invite players",
    detail: "Add them by email",
    to: "/dm/members",
    done: false,
  },
  {
    id: "schedule",
    title: "Schedule a session",
    detail: "Pick a date",
    to: "/schedule",
    done: true,
  },
];

function setup(list = steps) {
  const onDismiss = vi.fn();
  render(
    <MemoryRouter>
      <NextStepsCard steps={list} onDismiss={onDismiss} />
    </MemoryRouter>,
  );
  return { onDismiss, user: userEvent.setup() };
}

describe("NextStepsCard", () => {
  it("R18: lists the steps still to do as links", () => {
    setup();
    expect(screen.getByRole("link", { name: /Invite players/ })).toHaveAttribute(
      "href",
      "/dm/members",
    );
    expect(screen.queryByText("Schedule a session")).not.toBeInTheDocument();
  });

  it("R18: shows nothing once every step is done", () => {
    setup(steps.map((s) => ({ ...s, done: true })));
    expect(
      screen.queryByRole("region", { name: "Next steps" }),
    ).not.toBeInTheDocument();
  });

  it("R18: can be dismissed", async () => {
    const { onDismiss, user } = setup();
    await user.click(screen.getByRole("button", { name: "Dismiss next steps" }));
    expect(onDismiss).toHaveBeenCalled();
  });
});
