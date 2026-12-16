import type { ReactNode } from "react";
import { ErrorBoundary } from "@/core/components/ErrorBoundary";
import { useCampaign } from "@/core/context/CampaignContext";
import { collectSlots } from "./addons";
import { useCurrentAddOns } from "./addOnsState";
import type { AddOn, SlotProps } from "./contract";

type Props = Omit<SlotProps["portrait"], "children">;

/**
 * The app's portrait, wrapped by each add-on that fills the `portrait` slot
 * (decision 0058). An add-on that throws falls back to the portrait it was
 * given, so a broken add-on never leaves a hole where a face should be.
 */
export function PortraitSlotView({
  modules,
  props,
  children,
}: {
  modules: AddOn[];
  props: Props;
  children: ReactNode;
}) {
  return collectSlots(modules, "portrait").reduce<ReactNode>(
    (inner, { id, Component }) => (
      <ErrorBoundary key={id} fallback={inner}>
        <Component {...props}>{inner}</Component>
      </ErrorBoundary>
    ),
    children,
  );
}

/** For the current campaign's characters only; others get the plain portrait. */
export function PortraitSlot({ children, ...props }: Props & { children: ReactNode }) {
  const { modules } = useCurrentAddOns();
  const { campaign } = useCampaign();
  if (props.campaignId !== campaign?.id) return children;
  return (
    <PortraitSlotView modules={modules} props={props}>
      {children}
    </PortraitSlotView>
  );
}
