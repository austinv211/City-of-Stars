import { useNavigate } from "react-router";
import { Users } from "lucide-react";
import { Skeleton } from "@/core/components/ui/skeleton";
import { CharacterCard } from "@/features/characters/components/CharacterCard";
import { useCharacters } from "@/features/characters/hooks/useCharacters";
import { useCampaign } from "@/core/context/CampaignContext";
import NoCampaignMessage from "@/features/dm/components/NoCampaignMessage";
import type { Character } from "@/features/characters/types/character.types";
import { uniqueMembers, useCampaignRoster } from "../hooks/useCampaignRoster";

/**
 * Each player's characters by status, in the order and colours of the
 * player's own Characters page (decision 0095).
 */
const STATUS_GROUPS = [
  { status: "active", label: "Active", tone: "text-success" },
  { status: "draft", label: "Drafts", tone: "text-secondary" },
  { status: "backup", label: "Backups", tone: "text-primary" },
] as const;

export default function DmCharactersPage() {
  const navigate = useNavigate();
  const { campaign } = useCampaign();
  const { characters, loading: charsLoading } = useCharacters();
  const { members, loading: membersLoading } = useCampaignRoster(campaign?.id);

  if (!campaign) return <NoCampaignMessage />;

  const loading = charsLoading || membersLoading;
  const nameByOwner = new Map(
    uniqueMembers(members).map((m) => [m.user_id, m.display_name]),
  );

  const grouped = characters.reduce<Map<string, Character[]>>((acc, c) => {
    const list = acc.get(c.owner_id) ?? [];
    list.push(c);
    acc.set(c.owner_id, list);
    return acc;
  }, new Map());

  return (
    <div className="space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-2xl font-bold text-transparent">
          Campaign Characters
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">{campaign.name}</p>
      </div>

      {loading ? (
        <div className="space-y-8">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ))}
        </div>
      ) : grouped.size === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <Users className="h-10 w-10 text-muted-foreground opacity-40" />
          <p className="text-muted-foreground">No characters in this campaign yet.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {Array.from(grouped.entries()).map(([ownerId, chars]) => {
            const owner = nameByOwner.get(ownerId) ?? "Former member";
            const headingId = `owner-${ownerId}`;
            return (
              <section key={ownerId} aria-labelledby={headingId} className="space-y-3">
                <h2
                  id={headingId}
                  className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                >
                  {owner}
                </h2>
                {STATUS_GROUPS.map(({ status, label, tone }) => {
                  const list = chars.filter((c) => c.status === status);
                  if (list.length === 0) return null;
                  return (
                    <div key={status} className="space-y-2">
                      <h3 className={`text-xs font-medium ${tone}`}>{label}</h3>
                      {list.map((c) => (
                        <CharacterCard
                          key={c.id}
                          character={c}
                          onView={(ch) => void navigate(`/dm/characters/${ch.id}`)}
                        />
                      ))}
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
