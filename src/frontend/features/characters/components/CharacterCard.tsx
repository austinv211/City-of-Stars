import { DisguiseNote } from "./DisguiseNote";
import { initialsOf } from "@/lib/initials";
import { useNavigate } from "react-router";
import { Avatar, AvatarImage, AvatarFallback } from "@/core/components/ui/avatar";
import { Badge } from "@/core/components/ui/badge";
import { Button } from "@/core/components/ui/button";
import { Card, CardContent } from "@/core/components/ui/card";
import { LevelBadge } from "./LevelBadge";
import { Trash2, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { AddOnSlot } from "@/core/addons/AddOnSlot";
import { useAddOnPortrait } from "@/core/addons/useAddOnHooks";
import { PortraitSlot } from "@/core/addons/PortraitSlot";
import type { Character } from "../types/character.types";

interface Props {
  character: Character;
  isOwn?: boolean;
  onDelete?: (character: Character) => void;
  onSetActive?: (character: Character) => void;
  onView?: (character: Character) => void;
}

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline"> = {
  active: "default",
  draft: "secondary",
  backup: "outline",
};

/** The portrait, or one an add-on swaps in (add-on base R1), else initials. */
function CharacterAvatar({ character }: { character: Character }) {
  const portrait =
    useAddOnPortrait(character.campaign_id, character.id) ?? character.portrait_url;
  const initials = initialsOf(character.name);
  const avatar = (
    <Avatar className="h-14 w-14 shrink-0 border-2 border-border">
      {portrait && (
        <AvatarImage src={portrait} alt={character.name} className="object-cover" />
      )}
      <AvatarFallback>{initials}</AvatarFallback>
    </Avatar>
  );
  if (!character.campaign_id) return avatar;
  return (
    <PortraitSlot
      campaignId={character.campaign_id}
      characterId={character.id}
      size="card"
      round
      transformation={character.transformation}
    >
      {avatar}
    </PortraitSlot>
  );
}

export function CharacterCard({
  character,
  isOwn,
  onDelete,
  onSetActive,
  onView,
}: Props) {
  const navigate = useNavigate();

  const showSetActive = isOwn && character.status !== "active" && onSetActive;
  const showDelete = isOwn && onDelete;

  return (
    <Card
      className={cn(
        "cursor-pointer border-border/60 transition-all duration-150 hover:border-primary/50 hover:shadow-sm",
      )}
      data-addon-accent-host
      onClick={() => {
        if (onView) onView(character);
        else void navigate(`/characters/${character.id}`);
      }}
    >
      <CardContent className="flex items-center gap-4 p-4">
        <CharacterAvatar character={character} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate font-semibold">{character.name}</span>
            {isOwn && (
              <Badge variant="outline" className="text-xs">
                You
              </Badge>
            )}
            <Badge
              variant={STATUS_VARIANT[character.status] ?? "secondary"}
              className="text-xs capitalize"
            >
              {character.status}
            </Badge>
            {character.campaign_id && (
              <AddOnSlot
                name="characterBadge"
                props={{ campaignId: character.campaign_id, characterId: character.id }}
              />
            )}
            {character.level_up_pending && (
              <Badge variant="secondary" className="animate-pulse text-xs">
                Level Up! →
              </Badge>
            )}
          </div>
          <DisguiseNote transformation={character.transformation} className="mt-0.5 text-sm" />
          <p className="mt-0.5 truncate text-sm text-muted-foreground">
            {character.species} {character.class}
            {character.subclass ? ` · ${character.subclass}` : ""}
          </p>
          <p className="text-xs text-muted-foreground">{character.background}</p>
        </div>
        <LevelBadge level={character.level} />
        {(!!showSetActive || !!showDelete) && (
          <div className="flex shrink-0 gap-1">
            {showSetActive && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-primary"
                title="Set as active character"
                onClick={(e) => {
                  // The card opens the sheet; this button shouldn't.
                  e.stopPropagation();
                  onSetActive(character);
                }}
              >
                <Star className="h-4 w-4" />
              </Button>
            )}
            {showDelete && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                title="Delete character"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(character);
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
