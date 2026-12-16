import { useEffect, useRef } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

type Listener = (payload: unknown) => void;

interface Room {
  channel: RealtimeChannel;
  listeners: Map<string, Set<Listener>>;
}

const rooms = new Map<string, Room>();

function deliver(room: Room, name: string, payload: unknown) {
  for (const listener of room.listeners.get(name) ?? []) {
    try {
      listener(payload);
    } catch (error) {
      console.warn(`Campaign signal ${name}: a listener failed`, error);
    }
  }
}

/** One broadcast channel per campaign, shared by every signal and listener. */
function roomFor(campaignId: string): Room {
  const existing = rooms.get(campaignId);
  if (existing) return existing;
  const listeners = new Map<string, Set<Listener>>();
  const channel = supabase.channel(`addons:${campaignId}`);
  const room = { channel, listeners };
  channel
    .on("broadcast", { event: "signal" }, ({ payload }) => {
      const { name, data } = payload as { name: string; data: unknown };
      deliver(room, name, data);
    })
    .subscribe();
  rooms.set(campaignId, room);
  return room;
}

function leave(campaignId: string, room: Room) {
  if ([...room.listeners.values()].some((set) => set.size > 0)) return;
  rooms.delete(campaignId);
  void supabase.removeChannel(room.channel);
}

/**
 * Tells every screen open on the campaign that something happened (decision
 * 0068). Nothing is stored: a screen opened later never hears it. This
 * screen's own listeners hear it at once, without the round trip.
 */
export function sendCampaignSignal(campaignId: string, name: string, data: unknown) {
  const room = roomFor(campaignId);
  deliver(room, name, data);
  // The room stays open after a send: closing it at once could drop the send.
  void room.channel.send({ type: "broadcast", event: "signal", payload: { name, data } });
}

/** Calls `onSignal` for each `name` signal on the campaign while mounted. */
export function useCampaignSignal(
  campaignId: string | undefined,
  name: string,
  onSignal: (data: unknown) => void,
) {
  const latest = useRef(onSignal);
  useEffect(() => {
    latest.current = onSignal;
  });
  useEffect(() => {
    if (!campaignId) return;
    const room = roomFor(campaignId);
    const listener: Listener = (data) => {
      latest.current(data);
    };
    const set = room.listeners.get(name) ?? new Set<Listener>();
    set.add(listener);
    room.listeners.set(name, set);
    return () => {
      set.delete(listener);
      leave(campaignId, room);
    };
  }, [campaignId, name]);
}
