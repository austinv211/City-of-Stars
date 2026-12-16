import { DisguiseNote } from "../DisguiseNote";
import { useState } from "react";
import { Button } from "@/core/components/ui/button";
import { Badge } from "@/core/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/core/components/ui/avatar";
import { PortraitSlot } from "@/core/addons/PortraitSlot";
import { PortraitUpload } from "../PortraitUpload";
import { LevelBadge } from "../LevelBadge";
import type { CharacterWithScores } from "../../types/character.types";

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

/** Portrait, name, level, status and who the character is. */
export function SheetHeader({
  character,
  canEdit,
  isOwn,
  onLevelUp,
}: {
  character: CharacterWithScores;
  canEdit: boolean;
  isOwn: boolean;
  onLevelUp: () => void;
}) {
  const [portraitUrl, setPortraitUrl] = useState(character.portrait_url);
  const portrait = canEdit ? (
    <PortraitUpload
      characterId={character.id}
      portraitUrl={portraitUrl}
      name={character.name}
      onUpdated={setPortraitUrl}
    />
  ) : (
    <Avatar className="h-32 w-32 border-4 border-border">
      {portraitUrl && (
        <AvatarImage src={portraitUrl} alt={character.name} className="object-cover" />
      )}
      <AvatarFallback className="text-3xl">{initials(character.name)}</AvatarFallback>
    </Avatar>
  );
  return (
    <div className="flex items-start gap-6">
      <div className="relative pb-10">
        {character.campaign_id ? (
          <PortraitSlot
            campaignId={character.campaign_id}
            characterId={character.id}
            size="sheet"
            round
            transformation={character.transformation}
          >
            {portrait}
          </PortraitSlot>
        ) : (
          portrait
        )}
      </div>
      <div className="min-w-0 flex-1 pt-1">
        <div className="flex flex-wrap items-start gap-3">
          <h1 className="text-3xl font-bold">{character.name}</h1>
          <LevelBadge level={character.level} />
          <Badge
            variant={character.status === "active" ? "default" : "secondary"}
            className="capitalize"
          >
            {character.status}
          </Badge>
          {character.level_up_pending && isOwn && (
            <Button
              size="sm"
              variant="secondary"
              className="h-7 text-xs"
              onClick={onLevelUp}
            >
              Level Up Available! →
            </Button>
          )}
          {character.level_up_pending && !isOwn && (
            <Badge variant="default" className="bg-secondary text-secondary-foreground">
              Level Up Pending
            </Badge>
          )}
        </div>
        <DisguiseNote transformation={character.transformation} className="mt-1" />
        <p className="mt-1 text-muted-foreground">
          {character.species} {character.class}
          {character.subclass ? ` · ${character.subclass}` : ""}
        </p>
        <p className="text-sm text-muted-foreground">
          {character.background}
          {character.alignment ? ` · ${character.alignment}` : ""}
        </p>
      </div>
    </div>
  );
}
