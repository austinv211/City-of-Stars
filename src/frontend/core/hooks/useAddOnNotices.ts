import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/core/context/AuthContext";
import {
  fetchUnseenAddOnNotices,
  markAddOnNoticesSeen,
  type AddOnNotice,
} from "@/core/lib/addonsApi";

/**
 * "The DM turned on …" lines this user hasn't seen (R4; decision 0052).
 * The DM's own switches never notify the DM.
 */
export function useAddOnNotices(campaignId: string | undefined) {
  const { user } = useAuth();
  const userId = user?.id;
  const [state, setState] = useState<{ key?: string; notices: AddOnNotice[] }>({
    notices: [],
  });
  const key = campaignId && userId ? `${campaignId}:${userId}` : undefined;

  useEffect(() => {
    if (!campaignId || !userId) return;
    let cancelled = false;
    const k = `${campaignId}:${userId}`;
    const load = () =>
      void fetchUnseenAddOnNotices(campaignId, userId).then((notices) => {
        if (!cancelled) setState({ key: k, notices });
      });
    load();
    const channel = supabase
      .channel(`addon-notices:${campaignId}:${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "addon_notices",
          filter: `campaign_id=eq.${campaignId}`,
        },
        load,
      )
      .subscribe();
    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [campaignId, userId]);

  const dismiss = useCallback(async () => {
    if (!campaignId || !userId) return;
    setState({ key, notices: [] });
    await markAddOnNoticesSeen(campaignId, userId);
  }, [campaignId, userId, key]);

  return { notices: state.key === key ? state.notices : [], dismiss };
}
