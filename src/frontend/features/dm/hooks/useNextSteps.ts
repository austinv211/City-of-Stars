import { useState } from "react";
import { useCampaignRoster } from "./useCampaignRoster";
import type { NextStep } from "../components/NextStepsCard";

const KEY = (id: string) => `cityofstars:nextStepsDismissed:${id}`;

/**
 * The Next steps card's steps for a campaign (R18). A step is done when its
 * thing exists; the card's dismissal is remembered on this device.
 * "Add mechanics" joins when the mechanics page does (stage 1, R1).
 */
export function useNextSteps(campaignId: string, hasSession: boolean) {
  const { members, invites } = useCampaignRoster(campaignId);
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(KEY(campaignId)) === "1",
  );
  const steps: NextStep[] = [
    {
      id: "invite",
      title: "Invite players",
      detail: "Add them by email; they join when they sign in",
      to: "/dm/members",
      done: invites.length > 0 || members.some((m) => m.role === "player"),
    },
    {
      id: "schedule",
      title: "Schedule a session",
      detail: "Pick a date your players can make",
      to: "/schedule",
      done: hasSession,
    },
  ];
  function dismiss() {
    localStorage.setItem(KEY(campaignId), "1");
    setDismissed(true);
  }
  return { steps: dismissed ? [] : steps, dismiss };
}
