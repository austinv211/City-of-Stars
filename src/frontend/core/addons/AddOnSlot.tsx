import { ErrorBoundary } from "@/core/components/ErrorBoundary";
import { useCampaign } from "@/core/context/CampaignContext";
import { collectSlots } from "./addons";
import { useAddOnRegistry, useCurrentAddOns } from "./addOnsState";
import type { AddOn, SlotName, SlotProps } from "./contract";

interface ViewProps<K extends SlotName> {
  modules: AddOn[];
  /** Add-on id → display name, for the fallback. */
  names: Record<string, string>;
  name: K;
  props: SlotProps[K];
  /** Props for one add-on, when they differ by add-on (the creator step's choice). */
  propsFor?: (addonId: string) => SlotProps[K];
}

/** Each add-on's component for one slot, each in its own error boundary (R9). */
export function AddOnSlotView<K extends SlotName>({
  modules,
  names,
  name,
  props,
  propsFor,
}: ViewProps<K>) {
  const slots = collectSlots(modules, name);
  if (slots.length === 0) return null;
  return (
    <>
      {slots.map(({ id, Component }) => (
        <ErrorBoundary
          key={id}
          fallback={
            <p role="status" className="text-sm text-muted-foreground">
              {names[id] ?? id} hit a problem.
            </p>
          }
        >
          <Component {...(propsFor ? propsFor(id) : props)} />
        </ErrorBoundary>
      ))}
    </>
  );
}

/**
 * A named place add-ons draw into, for the current campaign's add-ons (R1).
 * A character from another campaign gets nothing: its add-ons aren't loaded.
 */
export function AddOnSlot<K extends SlotName>({
  name,
  props,
  propsFor,
}: {
  name: K;
  props: SlotProps[K];
  propsFor?: (addonId: string) => SlotProps[K];
}) {
  const { modules } = useCurrentAddOns();
  const registry = useAddOnRegistry();
  const { campaign } = useCampaign();
  if (props.campaignId !== campaign?.id) return null;
  const names = Object.fromEntries(registry.map((e) => [e.listing.id, e.listing.name]));
  return (
    <AddOnSlotView modules={modules} names={names} name={name} props={props} propsFor={propsFor} />
  );
}
