import { DmRollRequests } from "@/core/components/rolls/DmRollRequests";
import { useState } from "react";
import { BookOpen, Plus, TrendingUp } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import { Skeleton } from "@/core/components/ui/skeleton";
import { Separator } from "@/core/components/ui/separator";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/core/context/AuthContext";
import { useCampaign } from "@/core/context/CampaignContext";
import { asCurrency } from "@/core/lib/money";
import { NextSessionBanner } from "@/core/components/schedule/NextSessionBanner";
import { useScheduledSessions } from "@/core/hooks/useScheduledSessions";
import { useSessionNotes } from "@/features/campaign/hooks/useSessionNotes";
import { useCharacters } from "@/features/characters/hooks/useCharacters";
import { CampaignHeader } from "@/features/campaign/components/CampaignHeader";
import { CampaignSessionTabs } from "@/features/campaign/components/CampaignSessionTabs";
import type { Campaign } from "@/features/campaign/types/campaign.types";
import { useDmCampaigns, type DmCampaign } from "../hooks/useDmCampaigns";
import { useNextSteps } from "../hooks/useNextSteps";
import { DmCampaignCard } from "../components/DmCampaignCard";
import { NewCampaignDialog, type NewCampaign } from "../components/NewCampaignDialog";
import { NextStepsCard } from "../components/NextStepsCard";
import { CampaignMoneyRow } from "../components/CampaignMoneyRow";
import {
  DeleteCampaignDialog,
  LevelUpPartyDialog,
} from "../components/CampaignDialogs";

function NextSteps({
  campaignId,
  hasSession,
}: {
  campaignId: string;
  hasSession: boolean;
}) {
  const { steps, dismiss } = useNextSteps(campaignId, hasSession);
  return <NextStepsCard steps={steps} onDismiss={dismiss} />;
}

/** The open campaign's settings, next steps and session notes. */
function ActiveCampaign({ campaign, userId }: { campaign: Campaign; userId?: string }) {
  const { refreshCampaign } = useCampaign();
  const { notes } = useSessionNotes();
  const { characters } = useCharacters();
  const { next: nextSession } = useScheduledSessions(campaign.id);
  const [levelUpOpen, setLevelUpOpen] = useState(false);
  const active = characters.filter((c) => c.status === "active");
  const level = active.at(0)?.level ?? 1;

  async function levelUp() {
    await supabase.rpc("level_up_campaign", { campaign_id: campaign.id });
    setLevelUpOpen(false);
  }

  return (
    <>
      <Separator />
      <NextSteps
        key={campaign.id}
        campaignId={campaign.id}
        hasSession={nextSession !== null}
      />
      <NextSessionBanner session={nextSession} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <CampaignHeader
          campaign={campaign}
          isDM
          memberCount={characters.length}
          onEditDescription={async (desc) => {
            await supabase
              .from("campaigns")
              .update({ description: desc.trim() || null })
              .eq("id", campaign.id);
          }}
          onChangeIcon={async (icon) => {
            await supabase.from("campaigns").update({ icon }).eq("id", campaign.id);
          }}
        />
        <Button variant="outline" onClick={() => setLevelUpOpen(true)}>
          <TrendingUp className="mr-2 h-4 w-4" />
          Level Up Party
        </Button>
      </div>
      <CampaignMoneyRow
        campaignId={campaign.id}
        currency={asCurrency(campaign.currency)}
        canChange={campaign.created_by === userId}
        onChanged={refreshCampaign}
      />
      <DmRollRequests campaignId={campaign.id} />
      <CampaignSessionTabs
        currentSession={campaign.current_session}
        sessionLabel={campaign.session_label}
        notes={notes}
        activeCharacters={active}
        showDmNotes
      />
      <LevelUpPartyDialog
        open={levelUpOpen}
        onOpenChange={setLevelUpOpen}
        level={level}
        count={active.length}
        onConfirm={levelUp}
      />
    </>
  );
}

function CampaignList({
  campaigns,
  loading,
  userId,
  onDelete,
}: {
  campaigns: DmCampaign[];
  loading: boolean;
  userId?: string;
  onDelete: (c: DmCampaign) => void;
}) {
  const { campaign: open, campaignEncounters, switchCampaign } = useCampaign();
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (campaigns.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <BookOpen className="h-10 w-10 text-muted-foreground opacity-40" />
        <p className="text-muted-foreground">
          No campaigns yet. Create one to get started.
        </p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {campaigns.map((c) => (
        <DmCampaignCard
          key={c.id}
          campaign={c}
          active={open?.id === c.id}
          hasEncounter={!!campaignEncounters[c.id]}
          canDelete={c.created_by === userId}
          onSwitch={() => void switchCampaign(c.id)}
          onDelete={() => onDelete(c)}
        />
      ))}
    </div>
  );
}

export default function DmCampaignsPage() {
  const { user } = useAuth();
  const { campaign: activeCampaign, isDM, switchCampaign } = useCampaign();
  const { campaigns, loading, create, remove } = useDmCampaigns(user?.id);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DmCampaign | null>(null);

  async function handleCreate(c: NewCampaign) {
    const id = await create(c);
    setCreateOpen(false);
    await switchCampaign(id);
  }

  return (
    <div className="space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-2xl font-bold text-transparent">
            Campaigns
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Campaigns you run as Dungeon Master
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Campaign
        </Button>
      </div>

      <CampaignList
        campaigns={campaigns}
        loading={loading}
        userId={user?.id}
        onDelete={setDeleteTarget}
      />
      {activeCampaign && isDM && campaigns.length > 0 && (
        <ActiveCampaign campaign={activeCampaign} userId={user?.id} />
      )}

      {createOpen && (
        <NewCampaignDialog open onOpenChange={setCreateOpen} onCreate={handleCreate} />
      )}
      <DeleteCampaignDialog
        name={deleteTarget?.name ?? null}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await remove(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
