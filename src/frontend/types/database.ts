// ─────────────────────────────────────────────────────────────────────────────
// GENERATED FILE -- DO NOT EDIT BY HAND.
//
// Regenerate with the Supabase MCP `generate_typescript_types`, or:
//   npx supabase gen types typescript --linked > src/frontend/types/database.ts
//
// This is the schema's own account of itself, across all 82 migrations. The
// hand-written interfaces in features/*/types/*.ts predate it and are NOT
// checked against it -- which is the real type risk in this codebase, not
// missing annotations (type coverage is already 99.7%).
//
// Typing the supabase client with `createClient<Database>` makes schema drift
// a compile error. That migration is deliberately NOT done in the same commit
// that introduces this file, so the diff stays reviewable.
// ─────────────────────────────────────────────────────────────────────────────

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ability_requests: {
        Row: {
          ability_id: string
          answered_at: string | null
          answered_by: string | null
          campaign_id: string
          character_id: string
          created_at: string
          details: Json | null
          id: string
          requested_by: string
          status: string
        }
        ComputedFields: never
        Insert: {
          ability_id: string
          answered_at?: string | null
          answered_by?: string | null
          campaign_id: string
          character_id: string
          created_at?: string
          details?: Json | null
          id?: string
          requested_by: string
          status?: string
        }
        Update: {
          ability_id?: string
          answered_at?: string | null
          answered_by?: string | null
          campaign_id?: string
          character_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          requested_by?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ability_requests_ability_id_fkey"
            columns: ["ability_id"]
            isOneToOne: false
            referencedRelation: "campaign_abilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ability_requests_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ability_requests_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      ability_scores: {
        Row: {
          background_bonus_primary: string | null
          background_bonus_secondary: string | null
          character_id: string
          charisma: number
          constitution: number
          dexterity: number
          id: string
          intelligence: number
          method: string
          strength: number
          wisdom: number
        }
        ComputedFields: never
        Insert: {
          background_bonus_primary?: string | null
          background_bonus_secondary?: string | null
          character_id: string
          charisma?: number
          constitution?: number
          dexterity?: number
          id?: string
          intelligence?: number
          method?: string
          strength?: number
          wisdom?: number
        }
        Update: {
          background_bonus_primary?: string | null
          background_bonus_secondary?: string | null
          character_id?: string
          charisma?: number
          constitution?: number
          dexterity?: number
          id?: string
          intelligence?: number
          method?: string
          strength?: number
          wisdom?: number
        }
        Relationships: [
          {
            foreignKeyName: "ability_scores_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: true
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      addon_notice_reads: {
        Row: {
          campaign_id: string
          seen_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          seen_at?: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          seen_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "addon_notice_reads_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      addon_notices: {
        Row: {
          addon_id: string
          campaign_id: string
          created_at: string
          created_by: string | null
          enabled: boolean
          id: string
        }
        ComputedFields: never
        Insert: {
          addon_id: string
          campaign_id: string
          created_at?: string
          created_by?: string | null
          enabled: boolean
          id?: string
        }
        Update: {
          addon_id?: string
          campaign_id?: string
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "addon_notices_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      allowed_emails: {
        Row: {
          app_role: Database["public"]["Enums"]["app_role"]
          created_at: string
          email: string
          id: string
          invited_by: string | null
        }
        ComputedFields: never
        Insert: {
          app_role?: Database["public"]["Enums"]["app_role"]
          created_at?: string
          email: string
          id?: string
          invited_by?: string | null
        }
        Update: {
          app_role?: Database["public"]["Enums"]["app_role"]
          created_at?: string
          email?: string
          id?: string
          invited_by?: string | null
        }
        Relationships: []
      }
      campaign_abilities: {
        Row: {
          addon_id: string | null
          addon_key: string | null
          all_characters: boolean
          campaign_id: string
          character_ids: string[]
          concentration: boolean
          cost_amount: number
          cost_meter_id: string | null
          created_at: string
          description: string | null
          effect: string | null
          enabled: boolean
          heals: boolean
          id: string
          name: string
          position: number
          requires_meter_id: string | null
          requires_value: number | null
          slot: string | null
          spell_slot: number | null
          targets_others: boolean
          transforms: boolean
          who: string
        }
        ComputedFields: never
        Insert: {
          addon_id?: string | null
          addon_key?: string | null
          all_characters?: boolean
          campaign_id: string
          character_ids?: string[]
          concentration?: boolean
          cost_amount?: number
          cost_meter_id?: string | null
          created_at?: string
          description?: string | null
          effect?: string | null
          enabled?: boolean
          heals?: boolean
          id?: string
          name: string
          position?: number
          requires_meter_id?: string | null
          requires_value?: number | null
          slot?: string | null
          spell_slot?: number | null
          targets_others?: boolean
          transforms?: boolean
          who?: string
        }
        Update: {
          addon_id?: string | null
          addon_key?: string | null
          all_characters?: boolean
          campaign_id?: string
          character_ids?: string[]
          concentration?: boolean
          cost_amount?: number
          cost_meter_id?: string | null
          created_at?: string
          description?: string | null
          effect?: string | null
          enabled?: boolean
          heals?: boolean
          id?: string
          name?: string
          position?: number
          requires_meter_id?: string | null
          requires_value?: number | null
          slot?: string | null
          spell_slot?: number | null
          targets_others?: boolean
          transforms?: boolean
          who?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_abilities_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_abilities_cost_meter_id_fkey"
            columns: ["cost_meter_id"]
            isOneToOne: false
            referencedRelation: "campaign_meters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_abilities_requires_meter_id_fkey"
            columns: ["requires_meter_id"]
            isOneToOne: false
            referencedRelation: "campaign_meters"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_addons: {
        Row: {
          addon_id: string
          campaign_id: string
          data: NonNullable<Json>
          data_version: number
          enabled: boolean
          settings: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          addon_id: string
          campaign_id: string
          data?: NonNullable<Json>
          data_version?: number
          enabled?: boolean
          settings?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          addon_id?: string
          campaign_id?: string
          data?: NonNullable<Json>
          data_version?: number
          enabled?: boolean
          settings?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_addons_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_invites: {
        Row: {
          campaign_id: string
          created_at: string
          email: string
          id: string
          invited_by: string | null
          role: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          email: string
          id?: string
          invited_by?: string | null
          role?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          email?: string
          id?: string
          invited_by?: string | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_invites_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_items: {
        Row: {
          campaign_id: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          item_name: string
          weight: number | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          item_name: string
          weight?: number | null
        }
        Update: {
          campaign_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          item_name?: string
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_items_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_log: {
        Row: {
          campaign_id: string
          cause: string
          changed_at: string
          changed_by: string | null
          id: string
          meter_id: string | null
          meter_name: string
          new_value: number
          old_value: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          cause: string
          changed_at?: string
          changed_by?: string | null
          id?: string
          meter_id?: string | null
          meter_name: string
          new_value: number
          old_value: number
        }
        Update: {
          campaign_id?: string
          cause?: string
          changed_at?: string
          changed_by?: string | null
          id?: string
          meter_id?: string | null
          meter_name?: string
          new_value?: number
          old_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "campaign_log_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_log_meter_id_fkey"
            columns: ["meter_id"]
            isOneToOne: false
            referencedRelation: "campaign_meters"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_members: {
        Row: {
          campaign_id: string
          id: string
          joined_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          id?: string
          joined_at?: string
          role: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_members_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_meters: {
        Row: {
          addon_id: string | null
          addon_key: string | null
          all_characters: boolean
          campaign_id: string
          character_ids: string[]
          color: string
          created_at: string
          description: string | null
          enabled: boolean
          icon: string | null
          id: string
          max_value: number
          min_value: number
          name: string
          position: number
          scope: string
          start_value: number
        }
        ComputedFields: never
        Insert: {
          addon_id?: string | null
          addon_key?: string | null
          all_characters?: boolean
          campaign_id: string
          character_ids?: string[]
          color?: string
          created_at?: string
          description?: string | null
          enabled?: boolean
          icon?: string | null
          id?: string
          max_value: number
          min_value?: number
          name: string
          position?: number
          scope: string
          start_value?: number
        }
        Update: {
          addon_id?: string | null
          addon_key?: string | null
          all_characters?: boolean
          campaign_id?: string
          character_ids?: string[]
          color?: string
          created_at?: string
          description?: string | null
          enabled?: boolean
          icon?: string | null
          id?: string
          max_value?: number
          min_value?: number
          name?: string
          position?: number
          scope?: string
          start_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "campaign_meters_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          created_at: string
          created_by: string
          currency: NonNullable<Json>
          current_session: number
          description: string | null
          icon: string | null
          id: string
          mechanics_changed_at: string | null
          name: string
          session_label: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          currency?: NonNullable<Json>
          current_session?: number
          description?: string | null
          icon?: string | null
          id?: string
          mechanics_changed_at?: string | null
          name: string
          session_label?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          currency?: NonNullable<Json>
          current_session?: number
          description?: string | null
          icon?: string | null
          id?: string
          mechanics_changed_at?: string | null
          name?: string
          session_label?: string
        }
        Relationships: []
      }
      character_addon_data: {
        Row: {
          addon_id: string
          character_id: string
          data: NonNullable<Json>
          data_version: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          addon_id: string
          character_id: string
          data?: NonNullable<Json>
          data_version?: number
          updated_at?: string
        }
        Update: {
          addon_id?: string
          character_id?: string
          data?: NonNullable<Json>
          data_version?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "character_addon_data_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      character_attacks: {
        Row: {
          attack_modifier: number
          character_id: string
          created_at: string
          damage_modifier: number
          damage_type: string
          dice_count: number
          dice_sides: number
          id: string
          is_finesse: boolean
          is_light: boolean
          is_ranged: boolean
          is_spell: boolean
          is_thrown: boolean
          mastery: string | null
          name: string
          notes: string | null
          versatile_sides: number | null
        }
        ComputedFields: never
        Insert: {
          attack_modifier?: number
          character_id: string
          created_at?: string
          damage_modifier?: number
          damage_type?: string
          dice_count?: number
          dice_sides?: number
          id?: string
          is_finesse?: boolean
          is_light?: boolean
          is_ranged?: boolean
          is_spell?: boolean
          is_thrown?: boolean
          mastery?: string | null
          name: string
          notes?: string | null
          versatile_sides?: number | null
        }
        Update: {
          attack_modifier?: number
          character_id?: string
          created_at?: string
          damage_modifier?: number
          damage_type?: string
          dice_count?: number
          dice_sides?: number
          id?: string
          is_finesse?: boolean
          is_light?: boolean
          is_ranged?: boolean
          is_spell?: boolean
          is_thrown?: boolean
          mastery?: string | null
          name?: string
          notes?: string | null
          versatile_sides?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "character_attacks_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      character_audit_log: {
        Row: {
          cause: string | null
          changed_at: string
          changed_by: string
          character_id: string
          field_name: string
          id: string
          new_value: string | null
          old_value: string | null
        }
        ComputedFields: never
        Insert: {
          cause?: string | null
          changed_at?: string
          changed_by: string
          character_id: string
          field_name: string
          id?: string
          new_value?: string | null
          old_value?: string | null
        }
        Update: {
          cause?: string | null
          changed_at?: string
          changed_by?: string
          character_id?: string
          field_name?: string
          id?: string
          new_value?: string | null
          old_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "character_audit_log_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      character_campaign_stats: {
        Row: {
          campaign_id: string
          character_id: string
          id: string
          stats: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          character_id: string
          id?: string
          stats?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          character_id?: string
          id?: string
          stats?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "character_campaign_stats_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "character_campaign_stats_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      character_features: {
        Row: {
          character_id: string
          choice: string | null
          created_at: string
          description: string | null
          id: string
          level_gained: number
          name: string
          sort_order: number
          source: string
        }
        ComputedFields: never
        Insert: {
          character_id: string
          choice?: string | null
          created_at?: string
          description?: string | null
          id?: string
          level_gained?: number
          name: string
          sort_order?: number
          source?: string
        }
        Update: {
          character_id?: string
          choice?: string | null
          created_at?: string
          description?: string | null
          id?: string
          level_gained?: number
          name?: string
          sort_order?: number
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "character_features_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      character_inventory: {
        Row: {
          character_id: string
          created_at: string
          description: string | null
          id: string
          is_attuned: boolean
          is_equipped: boolean
          is_pact_weapon: boolean
          item_name: string
          quantity: number
          requires_attunement: boolean
          weight: number | null
        }
        ComputedFields: never
        Insert: {
          character_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_attuned?: boolean
          is_equipped?: boolean
          is_pact_weapon?: boolean
          item_name: string
          quantity?: number
          requires_attunement?: boolean
          weight?: number | null
        }
        Update: {
          character_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_attuned?: boolean
          is_equipped?: boolean
          is_pact_weapon?: boolean
          item_name?: string
          quantity?: number
          requires_attunement?: boolean
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "character_inventory_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      character_proficiencies: {
        Row: {
          character_id: string
          id: string
          is_expertise: boolean
          skill: string
          source: string
        }
        ComputedFields: never
        Insert: {
          character_id: string
          id?: string
          is_expertise?: boolean
          skill: string
          source?: string
        }
        Update: {
          character_id?: string
          id?: string
          is_expertise?: boolean
          skill?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "character_proficiencies_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      character_resources: {
        Row: {
          character_id: string
          created_at: string
          current: number
          id: string
          max: number
          name: string
          recharge: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          character_id: string
          created_at?: string
          current?: number
          id?: string
          max?: number
          name: string
          recharge?: string
          sort_order?: number
        }
        Update: {
          character_id?: string
          created_at?: string
          current?: number
          id?: string
          max?: number
          name?: string
          recharge?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "character_resources_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      character_spell_slots: {
        Row: {
          character_id: string
          id: string
          slots_expended: number
          slots_total: number
          spell_level: number
        }
        ComputedFields: never
        Insert: {
          character_id: string
          id?: string
          slots_expended?: number
          slots_total?: number
          spell_level: number
        }
        Update: {
          character_id?: string
          id?: string
          slots_expended?: number
          slots_total?: number
          spell_level?: number
        }
        Relationships: [
          {
            foreignKeyName: "character_spell_slots_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      character_spells: {
        Row: {
          attack_type: string | null
          casting_time: string | null
          character_id: string
          components: string[] | null
          concentration: boolean
          created_at: string
          damage_dice: string | null
          damage_type: string | null
          description: string | null
          id: string
          is_prepared: boolean
          is_ritual: boolean
          level: number
          name: string
          range_text: string | null
          school: string | null
        }
        ComputedFields: never
        Insert: {
          attack_type?: string | null
          casting_time?: string | null
          character_id: string
          components?: string[] | null
          concentration?: boolean
          created_at?: string
          damage_dice?: string | null
          damage_type?: string | null
          description?: string | null
          id?: string
          is_prepared?: boolean
          is_ritual?: boolean
          level?: number
          name: string
          range_text?: string | null
          school?: string | null
        }
        Update: {
          attack_type?: string | null
          casting_time?: string | null
          character_id?: string
          components?: string[] | null
          concentration?: boolean
          created_at?: string
          damage_dice?: string | null
          damage_type?: string | null
          description?: string | null
          id?: string
          is_prepared?: boolean
          is_ritual?: boolean
          level?: number
          name?: string
          range_text?: string | null
          school?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "character_spells_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      character_surges: {
        Row: {
          applied_by: string | null
          campaign_id: string
          character_id: string
          created_at: string
          description: string | null
          effect_id: string | null
          ended_at: string | null
          id: string
          name: string
          roll: number | null
          surge_id: string | null
        }
        ComputedFields: never
        Insert: {
          applied_by?: string | null
          campaign_id: string
          character_id: string
          created_at?: string
          description?: string | null
          effect_id?: string | null
          ended_at?: string | null
          id?: string
          name: string
          roll?: number | null
          surge_id?: string | null
        }
        Update: {
          applied_by?: string | null
          campaign_id?: string
          character_id?: string
          created_at?: string
          description?: string | null
          effect_id?: string | null
          ended_at?: string | null
          id?: string
          name?: string
          roll?: number | null
          surge_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "character_surges_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "character_surges_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "character_surges_effect_id_fkey"
            columns: ["effect_id"]
            isOneToOne: false
            referencedRelation: "encounter_effects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "character_surges_surge_id_fkey"
            columns: ["surge_id"]
            isOneToOne: false
            referencedRelation: "wild_magic_surges"
            referencedColumns: ["id"]
          },
        ]
      }
      characters: {
        Row: {
          ac: number | null
          alignment: string | null
          armor_proficiencies: string[]
          art_url: string | null
          background: string
          backstory: string | null
          blindsight: number | null
          bonds: string | null
          build: Json | null
          burrow_speed: number | null
          campaign_id: string
          class: string
          climb_speed: number | null
          concentrating_on: string | null
          condition_immunities: string[]
          conditions: string[]
          created_at: string
          currency_dollars: number
          damage_immunities: string[]
          damage_resistances: string[]
          damage_vulnerabilities: string[]
          darkvision: number | null
          death_save_failures: number
          death_save_successes: number
          editing_by: string | null
          editing_since: string | null
          exhaustion: number
          features_notes: string | null
          flaws: string | null
          fly_speed: number | null
          heroic_inspiration: boolean
          hit_dice_current: number | null
          hp_current: number | null
          hp_max: number | null
          hp_temp: number
          id: string
          ideals: string | null
          is_locked: boolean
          languages_known: string[]
          level: number
          level_up_pending: boolean
          money: NonNullable<Json>
          name: string
          owner_id: string
          personality_traits: string | null
          portrait_url: string | null
          saving_throw_proficiencies: string[]
          size: string
          species: string
          speed: number
          spellcasting_ability: string | null
          status: string
          subclass: string | null
          swim_speed: number | null
          tool_proficiencies: string[]
          transformation: Json | null
          tremorsense: number | null
          truesight: number | null
          updated_at: string
          weapon_proficiencies: string[]
          wild_shape: string | null
          will_of_void: number
          will_of_void_notes: string | null
        }
        ComputedFields: never
        Insert: {
          ac?: number | null
          alignment?: string | null
          armor_proficiencies?: string[]
          art_url?: string | null
          background: string
          backstory?: string | null
          blindsight?: number | null
          bonds?: string | null
          build?: Json | null
          burrow_speed?: number | null
          campaign_id: string
          class: string
          climb_speed?: number | null
          concentrating_on?: string | null
          condition_immunities?: string[]
          conditions?: string[]
          created_at?: string
          currency_dollars?: number
          damage_immunities?: string[]
          damage_resistances?: string[]
          damage_vulnerabilities?: string[]
          darkvision?: number | null
          death_save_failures?: number
          death_save_successes?: number
          editing_by?: string | null
          editing_since?: string | null
          exhaustion?: number
          features_notes?: string | null
          flaws?: string | null
          fly_speed?: number | null
          heroic_inspiration?: boolean
          hit_dice_current?: number | null
          hp_current?: number | null
          hp_max?: number | null
          hp_temp?: number
          id?: string
          ideals?: string | null
          is_locked?: boolean
          languages_known?: string[]
          level?: number
          level_up_pending?: boolean
          money?: NonNullable<Json>
          name: string
          owner_id: string
          personality_traits?: string | null
          portrait_url?: string | null
          saving_throw_proficiencies?: string[]
          size?: string
          species: string
          speed?: number
          spellcasting_ability?: string | null
          status?: string
          subclass?: string | null
          swim_speed?: number | null
          tool_proficiencies?: string[]
          transformation?: Json | null
          tremorsense?: number | null
          truesight?: number | null
          updated_at?: string
          weapon_proficiencies?: string[]
          wild_shape?: string | null
          will_of_void?: number
          will_of_void_notes?: string | null
        }
        Update: {
          ac?: number | null
          alignment?: string | null
          armor_proficiencies?: string[]
          art_url?: string | null
          background?: string
          backstory?: string | null
          blindsight?: number | null
          bonds?: string | null
          build?: Json | null
          burrow_speed?: number | null
          campaign_id?: string
          class?: string
          climb_speed?: number | null
          concentrating_on?: string | null
          condition_immunities?: string[]
          conditions?: string[]
          created_at?: string
          currency_dollars?: number
          damage_immunities?: string[]
          damage_resistances?: string[]
          damage_vulnerabilities?: string[]
          darkvision?: number | null
          death_save_failures?: number
          death_save_successes?: number
          editing_by?: string | null
          editing_since?: string | null
          exhaustion?: number
          features_notes?: string | null
          flaws?: string | null
          fly_speed?: number | null
          heroic_inspiration?: boolean
          hit_dice_current?: number | null
          hp_current?: number | null
          hp_max?: number | null
          hp_temp?: number
          id?: string
          ideals?: string | null
          is_locked?: boolean
          languages_known?: string[]
          level?: number
          level_up_pending?: boolean
          money?: NonNullable<Json>
          name?: string
          owner_id?: string
          personality_traits?: string | null
          portrait_url?: string | null
          saving_throw_proficiencies?: string[]
          size?: string
          species?: string
          speed?: number
          spellcasting_ability?: string | null
          status?: string
          subclass?: string | null
          swim_speed?: number | null
          tool_proficiencies?: string[]
          transformation?: Json | null
          tremorsense?: number | null
          truesight?: number | null
          updated_at?: string
          weapon_proficiencies?: string[]
          wild_shape?: string | null
          will_of_void?: number
          will_of_void_notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "characters_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_monsters: {
        Row: {
          ac: number
          actions: NonNullable<Json>
          alignment: string | null
          campaign_id: string
          cha_score: number
          con_score: number
          condition_immunities: string[]
          cr: string
          created_at: string
          created_by: string | null
          damage_immunities: string[]
          damage_resistances: string[]
          default_initiative: number
          description: string | null
          dex_score: number
          hp: number
          id: string
          int_score: number
          languages: string | null
          legendary_actions: NonNullable<Json>
          name: string
          portrait_url: string | null
          senses: string | null
          size: string
          special_abilities: NonNullable<Json>
          speed: number
          str_score: number
          type: string
          wis_score: number
          xp: number
        }
        ComputedFields: never
        Insert: {
          ac?: number
          actions?: NonNullable<Json>
          alignment?: string | null
          campaign_id: string
          cha_score?: number
          con_score?: number
          condition_immunities?: string[]
          cr?: string
          created_at?: string
          created_by?: string | null
          damage_immunities?: string[]
          damage_resistances?: string[]
          default_initiative?: number
          description?: string | null
          dex_score?: number
          hp?: number
          id?: string
          int_score?: number
          languages?: string | null
          legendary_actions?: NonNullable<Json>
          name: string
          portrait_url?: string | null
          senses?: string | null
          size?: string
          special_abilities?: NonNullable<Json>
          speed?: number
          str_score?: number
          type?: string
          wis_score?: number
          xp?: number
        }
        Update: {
          ac?: number
          actions?: NonNullable<Json>
          alignment?: string | null
          campaign_id?: string
          cha_score?: number
          con_score?: number
          condition_immunities?: string[]
          cr?: string
          created_at?: string
          created_by?: string | null
          damage_immunities?: string[]
          damage_resistances?: string[]
          default_initiative?: number
          description?: string | null
          dex_score?: number
          hp?: number
          id?: string
          int_score?: number
          languages?: string | null
          legendary_actions?: NonNullable<Json>
          name?: string
          portrait_url?: string | null
          senses?: string | null
          size?: string
          special_abilities?: NonNullable<Json>
          speed?: number
          str_score?: number
          type?: string
          wis_score?: number
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "custom_monsters_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      dice_rolls: {
        Row: {
          campaign_id: string
          character_id: string | null
          character_name: string | null
          context: Json | null
          dice_type: string
          encounter_id: string | null
          id: string
          modifier: number
          result: number
          roll_type: string
          rolled_at: string
          rolled_by_dm: boolean
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          character_id?: string | null
          character_name?: string | null
          context?: Json | null
          dice_type: string
          encounter_id?: string | null
          id?: string
          modifier?: number
          result: number
          roll_type: string
          rolled_at?: string
          rolled_by_dm?: boolean
          total: number
          user_id: string
        }
        Update: {
          campaign_id?: string
          character_id?: string | null
          character_name?: string | null
          context?: Json | null
          dice_type?: string
          encounter_id?: string | null
          id?: string
          modifier?: number
          result?: number
          roll_type?: string
          rolled_at?: string
          rolled_by_dm?: boolean
          total?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dice_rolls_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dice_rolls_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dice_rolls_encounter_id_fkey"
            columns: ["encounter_id"]
            isOneToOne: false
            referencedRelation: "encounters"
            referencedColumns: ["id"]
          },
        ]
      }
      encounter_effects: {
        Row: {
          created_at: string
          created_by: string | null
          created_round: number
          created_turn_seq: number
          description: string | null
          encounter_id: string
          expiry: string
          id: string
          name: string
          rounds_remaining: number | null
          source_participant_id: string | null
          target_participant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          created_round?: number
          created_turn_seq?: number
          description?: string | null
          encounter_id: string
          expiry: string
          id?: string
          name: string
          rounds_remaining?: number | null
          source_participant_id?: string | null
          target_participant_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          created_round?: number
          created_turn_seq?: number
          description?: string | null
          encounter_id?: string
          expiry?: string
          id?: string
          name?: string
          rounds_remaining?: number | null
          source_participant_id?: string | null
          target_participant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encounter_effects_encounter_id_fkey"
            columns: ["encounter_id"]
            isOneToOne: false
            referencedRelation: "encounters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encounter_effects_source_fkey"
            columns: ["source_participant_id", "encounter_id"]
            isOneToOne: false
            referencedRelation: "encounter_participants"
            referencedColumns: ["id", "encounter_id"]
          },
          {
            foreignKeyName: "encounter_effects_target_fkey"
            columns: ["target_participant_id", "encounter_id"]
            isOneToOne: false
            referencedRelation: "encounter_participants"
            referencedColumns: ["id", "encounter_id"]
          },
        ]
      }
      encounter_events: {
        Row: {
          actor_id: string | null
          created_at: string
          encounter_id: string
          id: number
          kind: string
          participant_id: string | null
          payload: NonNullable<Json>
          round: number | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          encounter_id: string
          id?: number
          kind: string
          participant_id?: string | null
          payload: NonNullable<Json>
          round?: number | null
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          encounter_id?: string
          id?: number
          kind?: string
          participant_id?: string | null
          payload?: NonNullable<Json>
          round?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "encounter_events_encounter_id_fkey"
            columns: ["encounter_id"]
            isOneToOne: false
            referencedRelation: "encounters"
            referencedColumns: ["id"]
          },
        ]
      }
      encounter_participants: {
        Row: {
          ac: number
          action_used: boolean
          actions: Json | null
          art_url: string | null
          bonus_used: boolean
          cha_score: number | null
          character_id: string | null
          con_score: number | null
          concentrating_on: string | null
          conditions: string[]
          cover: string
          damage_immunities: string[]
          damage_resistances: string[]
          damage_vulnerabilities: string[]
          death_save_failures: number
          death_save_successes: number
          description: string | null
          dex_score: number | null
          dodging: boolean
          encounter_id: string
          exhaustion: number
          has_rolled_initiative: boolean
          heroic_inspiration: boolean
          hp_current: number
          hp_max: number
          hp_temp: number
          id: string
          initiative_order: number
          initiative_score: number
          int_score: number | null
          is_player: boolean
          legendary_actions: Json | null
          legendary_actions_max: number
          legendary_actions_remaining: number
          name: string
          nickname: string | null
          owner_id: string | null
          portrait_url: string | null
          reaction_used: boolean
          size: string | null
          special_abilities: Json | null
          str_score: number | null
          wis_score: number | null
        }
        ComputedFields: never
        Insert: {
          ac?: number
          action_used?: boolean
          actions?: Json | null
          art_url?: string | null
          bonus_used?: boolean
          cha_score?: number | null
          character_id?: string | null
          con_score?: number | null
          concentrating_on?: string | null
          conditions?: string[]
          cover?: string
          damage_immunities?: string[]
          damage_resistances?: string[]
          damage_vulnerabilities?: string[]
          death_save_failures?: number
          death_save_successes?: number
          description?: string | null
          dex_score?: number | null
          dodging?: boolean
          encounter_id: string
          exhaustion?: number
          has_rolled_initiative?: boolean
          heroic_inspiration?: boolean
          hp_current?: number
          hp_max?: number
          hp_temp?: number
          id?: string
          initiative_order?: number
          initiative_score?: number
          int_score?: number | null
          is_player?: boolean
          legendary_actions?: Json | null
          legendary_actions_max?: number
          legendary_actions_remaining?: number
          name: string
          nickname?: string | null
          owner_id?: string | null
          portrait_url?: string | null
          reaction_used?: boolean
          size?: string | null
          special_abilities?: Json | null
          str_score?: number | null
          wis_score?: number | null
        }
        Update: {
          ac?: number
          action_used?: boolean
          actions?: Json | null
          art_url?: string | null
          bonus_used?: boolean
          cha_score?: number | null
          character_id?: string | null
          con_score?: number | null
          concentrating_on?: string | null
          conditions?: string[]
          cover?: string
          damage_immunities?: string[]
          damage_resistances?: string[]
          damage_vulnerabilities?: string[]
          death_save_failures?: number
          death_save_successes?: number
          description?: string | null
          dex_score?: number | null
          dodging?: boolean
          encounter_id?: string
          exhaustion?: number
          has_rolled_initiative?: boolean
          heroic_inspiration?: boolean
          hp_current?: number
          hp_max?: number
          hp_temp?: number
          id?: string
          initiative_order?: number
          initiative_score?: number
          int_score?: number | null
          is_player?: boolean
          legendary_actions?: Json | null
          legendary_actions_max?: number
          legendary_actions_remaining?: number
          name?: string
          nickname?: string | null
          owner_id?: string | null
          portrait_url?: string | null
          reaction_used?: boolean
          size?: string | null
          special_abilities?: Json | null
          str_score?: number | null
          wis_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "encounter_participants_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encounter_participants_encounter_id_fkey"
            columns: ["encounter_id"]
            isOneToOne: false
            referencedRelation: "encounters"
            referencedColumns: ["id"]
          },
        ]
      }
      encounters: {
        Row: {
          campaign_id: string
          created_at: string
          created_by: string
          current_participant_id: string | null
          ended_at: string | null
          id: string
          is_template: boolean
          lair_action_initiative: number | null
          name: string
          round: number
          started_at: string | null
          status: string
          turn_seq: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          created_by: string
          current_participant_id?: string | null
          ended_at?: string | null
          id?: string
          is_template?: boolean
          lair_action_initiative?: number | null
          name?: string
          round?: number
          started_at?: string | null
          status?: string
          turn_seq?: number
        }
        Update: {
          campaign_id?: string
          created_at?: string
          created_by?: string
          current_participant_id?: string | null
          ended_at?: string | null
          id?: string
          is_template?: boolean
          lair_action_initiative?: number | null
          name?: string
          round?: number
          started_at?: string | null
          status?: string
          turn_seq?: number
        }
        Relationships: [
          {
            foreignKeyName: "encounters_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      mechanic_notices: {
        Row: {
          campaign_id: string
          character_id: string | null
          created_at: string
          id: string
          message: string
          seen: boolean
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          character_id?: string | null
          created_at?: string
          id?: string
          message: string
          seen?: boolean
        }
        Update: {
          campaign_id?: string
          character_id?: string | null
          created_at?: string
          id?: string
          message?: string
          seen?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "mechanic_notices_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mechanic_notices_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      mechanic_triggers: {
        Row: {
          addon_id: string | null
          addon_key: string | null
          amount: string | null
          campaign_id: string
          created_at: string
          effect: string
          enabled: boolean
          event_ability_id: string | null
          event_condition: string | null
          event_kind: string
          event_meter_id: string | null
          event_value: number | null
          id: string
          message: string | null
          position: number
          save_ability: string | null
          save_dc: number | null
          target: string
          target_meter_id: string | null
        }
        ComputedFields: never
        Insert: {
          addon_id?: string | null
          addon_key?: string | null
          amount?: string | null
          campaign_id: string
          created_at?: string
          effect: string
          enabled?: boolean
          event_ability_id?: string | null
          event_condition?: string | null
          event_kind: string
          event_meter_id?: string | null
          event_value?: number | null
          id?: string
          message?: string | null
          position?: number
          save_ability?: string | null
          save_dc?: number | null
          target?: string
          target_meter_id?: string | null
        }
        Update: {
          addon_id?: string | null
          addon_key?: string | null
          amount?: string | null
          campaign_id?: string
          created_at?: string
          effect?: string
          enabled?: boolean
          event_ability_id?: string | null
          event_condition?: string | null
          event_kind?: string
          event_meter_id?: string | null
          event_value?: number | null
          id?: string
          message?: string | null
          position?: number
          save_ability?: string | null
          save_dc?: number | null
          target?: string
          target_meter_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mechanic_triggers_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mechanic_triggers_event_ability_id_fkey"
            columns: ["event_ability_id"]
            isOneToOne: false
            referencedRelation: "campaign_abilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mechanic_triggers_event_meter_id_fkey"
            columns: ["event_meter_id"]
            isOneToOne: false
            referencedRelation: "campaign_meters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mechanic_triggers_target_meter_id_fkey"
            columns: ["target_meter_id"]
            isOneToOne: false
            referencedRelation: "campaign_meters"
            referencedColumns: ["id"]
          },
        ]
      }
      meter_values: {
        Row: {
          character_id: string | null
          id: string
          meter_id: string
          notes: string | null
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          character_id?: string | null
          id?: string
          meter_id: string
          notes?: string | null
          updated_at?: string
          value: number
        }
        Update: {
          character_id?: string | null
          id?: string
          meter_id?: string
          notes?: string | null
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "meter_values_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meter_values_meter_id_fkey"
            columns: ["meter_id"]
            isOneToOne: false
            referencedRelation: "campaign_meters"
            referencedColumns: ["id"]
          },
        ]
      }
      party_stats: {
        Row: {
          campaign_id: string
          id: string
          stats: NonNullable<Json>
          updated_at: string
          void_alignment: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          id?: string
          stats?: NonNullable<Json>
          updated_at?: string
          void_alignment?: number
        }
        Update: {
          campaign_id?: string
          id?: string
          stats?: NonNullable<Json>
          updated_at?: string
          void_alignment?: number
        }
        Relationships: [
          {
            foreignKeyName: "party_stats_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: true
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
        }
        Relationships: []
      }
      roll_request_dcs: {
        Row: {
          dc: number
          request_id: string
        }
        ComputedFields: never
        Insert: {
          dc: number
          request_id: string
        }
        Update: {
          dc?: number
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "roll_request_dcs_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "roll_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      roll_request_targets: {
        Row: {
          answered_at: string | null
          campaign_id: string
          character_id: string
          face: number | null
          id: string
          method: string | null
          modifier: number | null
          request_id: string
          roll_id: string | null
          status: string
          total: number | null
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          campaign_id: string
          character_id: string
          face?: number | null
          id?: string
          method?: string | null
          modifier?: number | null
          request_id: string
          roll_id?: string | null
          status?: string
          total?: number | null
        }
        Update: {
          answered_at?: string | null
          campaign_id?: string
          character_id?: string
          face?: number | null
          id?: string
          method?: string | null
          modifier?: number | null
          request_id?: string
          roll_id?: string | null
          status?: string
          total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "roll_request_targets_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roll_request_targets_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roll_request_targets_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "roll_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roll_request_targets_roll_id_fkey"
            columns: ["roll_id"]
            isOneToOne: false
            referencedRelation: "dice_rolls"
            referencedColumns: ["id"]
          },
        ]
      }
      roll_requests: {
        Row: {
          ability: string | null
          advantage: string
          campaign_id: string
          created_at: string
          created_by: string
          dice: string | null
          encounter_id: string | null
          id: string
          kind: string
          message: string
          on_fail: Json | null
          request_key: string | null
          show_dc: boolean
          skill: string | null
          status: string
          roll_request_range: Record<string, unknown> | null
        }
        ComputedFields: "roll_request_range"
        Insert: {
          ability?: string | null
          advantage?: string
          campaign_id: string
          created_at?: string
          created_by?: string
          dice?: string | null
          encounter_id?: string | null
          id?: string
          kind: string
          message?: string
          on_fail?: Json | null
          request_key?: string | null
          show_dc?: boolean
          skill?: string | null
          status?: string
        }
        Update: {
          ability?: string | null
          advantage?: string
          campaign_id?: string
          created_at?: string
          created_by?: string
          dice?: string | null
          encounter_id?: string | null
          id?: string
          kind?: string
          message?: string
          on_fail?: Json | null
          request_key?: string | null
          show_dc?: boolean
          skill?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "roll_requests_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roll_requests_encounter_id_fkey"
            columns: ["encounter_id"]
            isOneToOne: false
            referencedRelation: "encounters"
            referencedColumns: ["id"]
          },
        ]
      }
      ruleset_content: {
        Row: {
          data: NonNullable<Json>
          key: string
          kind: string
          ruleset: string
          source: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          key: string
          kind: string
          ruleset: string
          source: NonNullable<Json>
        }
        Update: {
          data?: NonNullable<Json>
          key?: string
          kind?: string
          ruleset?: string
          source?: NonNullable<Json>
        }
        Relationships: []
      }
      scheduled_sessions: {
        Row: {
          campaign_id: string
          created_at: string
          created_by: string | null
          id: string
          location: string | null
          note: string | null
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          location?: string | null
          note?: string | null
          starts_at: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          location?: string | null
          note?: string | null
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_sessions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      session_availability: {
        Row: {
          campaign_id: string
          day: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          day: string
          status: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          campaign_id?: string
          day?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_availability_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      session_notes: {
        Row: {
          campaign_id: string
          content: string | null
          created_at: string
          id: string
          session_number: number
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          content?: string | null
          created_at?: string
          id?: string
          session_number: number
          updated_at?: string
          visibility?: string
        }
        Update: {
          campaign_id?: string
          content?: string | null
          created_at?: string
          id?: string
          session_number?: number
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_notes_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      srd_armor: {
        Row: {
          add_dex: boolean
          base_ac: number
          category: string
          id: string
          max_dex: number | null
          name: string
          stealth_disadvantage: boolean
          strength_req: number
          weight: number
        }
        ComputedFields: never
        Insert: {
          add_dex?: boolean
          base_ac: number
          category: string
          id?: string
          max_dex?: number | null
          name: string
          stealth_disadvantage?: boolean
          strength_req?: number
          weight?: number
        }
        Update: {
          add_dex?: boolean
          base_ac?: number
          category?: string
          id?: string
          max_dex?: number | null
          name?: string
          stealth_disadvantage?: boolean
          strength_req?: number
          weight?: number
        }
        Relationships: []
      }
      srd_backgrounds: {
        Row: {
          ability_scores: string[]
          equipment_description: string | null
          feat: string | null
          index: string
          name: string
          skill_proficiencies: string[]
          tool_proficiency: string | null
        }
        ComputedFields: never
        Insert: {
          ability_scores?: string[]
          equipment_description?: string | null
          feat?: string | null
          index: string
          name: string
          skill_proficiencies?: string[]
          tool_proficiency?: string | null
        }
        Update: {
          ability_scores?: string[]
          equipment_description?: string | null
          feat?: string | null
          index?: string
          name?: string
          skill_proficiencies?: string[]
          tool_proficiency?: string | null
        }
        Relationships: []
      }
      srd_class_features: {
        Row: {
          class_name: string
          feature_name: string
          id: string
          level: number
        }
        ComputedFields: never
        Insert: {
          class_name: string
          feature_name: string
          id?: string
          level: number
        }
        Update: {
          class_name?: string
          feature_name?: string
          id?: string
          level?: number
        }
        Relationships: []
      }
      srd_classes: {
        Row: {
          armor_proficiencies: string | null
          hit_die: number
          index: string
          is_spellcaster: boolean
          name: string
          primary_ability: string
          saving_throws: string[]
          skill_choices: string[]
          skill_count: number
          spell_slots_by_level: Json | null
          spellcasting_ability: string | null
          starting_equipment: string | null
          subclasses: string[]
          weapon_proficiencies: string | null
        }
        ComputedFields: never
        Insert: {
          armor_proficiencies?: string | null
          hit_die?: number
          index: string
          is_spellcaster?: boolean
          name: string
          primary_ability?: string
          saving_throws?: string[]
          skill_choices?: string[]
          skill_count?: number
          spell_slots_by_level?: Json | null
          spellcasting_ability?: string | null
          starting_equipment?: string | null
          subclasses?: string[]
          weapon_proficiencies?: string | null
        }
        Update: {
          armor_proficiencies?: string | null
          hit_die?: number
          index?: string
          is_spellcaster?: boolean
          name?: string
          primary_ability?: string
          saving_throws?: string[]
          skill_choices?: string[]
          skill_count?: number
          spell_slots_by_level?: Json | null
          spellcasting_ability?: string | null
          starting_equipment?: string | null
          subclasses?: string[]
          weapon_proficiencies?: string | null
        }
        Relationships: []
      }
      srd_feats: {
        Row: {
          category: string | null
          description: string
          index: string
          name: string
          prerequisite: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          description: string
          index: string
          name: string
          prerequisite?: string | null
        }
        Update: {
          category?: string | null
          description?: string
          index?: string
          name?: string
          prerequisite?: string | null
        }
        Relationships: []
      }
      srd_feature_details: {
        Row: {
          class_name: string
          description: string
          feature_name: string
          id: string
          level: number | null
        }
        ComputedFields: never
        Insert: {
          class_name: string
          description?: string
          feature_name: string
          id?: string
          level?: number | null
        }
        Update: {
          class_name?: string
          description?: string
          feature_name?: string
          id?: string
          level?: number | null
        }
        Relationships: []
      }
      srd_rules: {
        Row: {
          category: string
          content: string
          id: string
          slug: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          category: string
          content: string
          id?: string
          slug?: string | null
          title: string
        }
        Update: {
          category?: string
          content?: string
          id?: string
          slug?: string | null
          title?: string
        }
        Relationships: []
      }
      srd_species: {
        Row: {
          darkvision: number
          id: string
          name: string
          size: string
          source: string
          speed: number
        }
        ComputedFields: never
        Insert: {
          darkvision?: number
          id?: string
          name: string
          size: string
          source?: string
          speed?: number
        }
        Update: {
          darkvision?: number
          id?: string
          name?: string
          size?: string
          source?: string
          speed?: number
        }
        Relationships: []
      }
      srd_spells: {
        Row: {
          attack_type: string | null
          casting_time: string | null
          classes: string[] | null
          components: string[] | null
          concentration: boolean
          damage_dice: string | null
          damage_type: string | null
          description: string | null
          duration: string | null
          index: string
          level: number
          name: string
          range_text: string | null
          ritual: boolean
          school: string | null
        }
        ComputedFields: never
        Insert: {
          attack_type?: string | null
          casting_time?: string | null
          classes?: string[] | null
          components?: string[] | null
          concentration?: boolean
          damage_dice?: string | null
          damage_type?: string | null
          description?: string | null
          duration?: string | null
          index: string
          level: number
          name: string
          range_text?: string | null
          ritual?: boolean
          school?: string | null
        }
        Update: {
          attack_type?: string | null
          casting_time?: string | null
          classes?: string[] | null
          components?: string[] | null
          concentration?: boolean
          damage_dice?: string | null
          damage_type?: string | null
          description?: string | null
          duration?: string | null
          index?: string
          level?: number
          name?: string
          range_text?: string | null
          ritual?: boolean
          school?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          app_role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          app_role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vampire_feeds: {
        Row: {
          addon_id: string
          blood: string | null
          campaign_id: string
          cap: number
          character_id: string
          created_at: string
          frenzied: boolean
          id: string
          participant_id: string | null
          size: string
          status: string
          victim_name: string
        }
        ComputedFields: never
        Insert: {
          addon_id: string
          blood?: string | null
          campaign_id: string
          cap: number
          character_id: string
          created_at?: string
          frenzied?: boolean
          id?: string
          participant_id?: string | null
          size: string
          status?: string
          victim_name: string
        }
        Update: {
          addon_id?: string
          blood?: string | null
          campaign_id?: string
          cap?: number
          character_id?: string
          created_at?: string
          frenzied?: boolean
          id?: string
          participant_id?: string | null
          size?: string
          status?: string
          victim_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "vampire_feeds_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vampire_feeds_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vampire_feeds_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "encounter_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      wild_magic_surges: {
        Row: {
          campaign_id: string
          created_at: string
          description: string | null
          id: string
          lasts_rounds: number | null
          name: string
          roll_max: number | null
          roll_min: number | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          description?: string | null
          id?: string
          lasts_rounds?: number | null
          name: string
          roll_max?: number | null
          roll_min?: number | null
        }
        Update: {
          campaign_id?: string
          created_at?: string
          description?: string | null
          id?: string
          lasts_rounds?: number | null
          name?: string
          roll_max?: number | null
          roll_min?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "wild_magic_surges_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      addon_member_apply: {
        Args: {
          p_addon_id: string
          p_campaign_id: string
          p_character_id: string
          p_member: boolean
        }
        Returns: undefined
      }
      advance_encounter_turn: {
        Args: { p_encounter_id: string }
        Returns: undefined
      }
      answer_ability_request: {
        Args: { p_approve: boolean; p_request_id: string }
        Returns: Json
      }
      answer_roll_request: {
        Args: {
          p_method: string
          p_modifier: number
          p_natural: number
          p_target_id: string
        }
        Returns: Json
      }
      apply_wild_magic_surge: {
        Args: { p_character_id: string; p_roll?: number; p_surge_id?: string }
        Returns: {
          applied_by: string | null
          campaign_id: string
          character_id: string
          created_at: string
          description: string | null
          effect_id: string | null
          ended_at: string | null
          id: string
          name: string
          roll: number | null
          surge_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "character_surges"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      backfill_campaign_money: {
        Args: { p_campaign_id: string; p_currency: Json }
        Returns: undefined
      }
      campaign_from_media_path: { Args: { p_name: string }; Returns: string }
      can_read_character_addon: {
        Args: { p_character_id: string }
        Returns: boolean
      }
      can_write_character_addon: {
        Args: { p_character_id: string }
        Returns: boolean
      }
      change_campaign_currency: {
        Args: { p_campaign_id: string; p_currency: Json }
        Returns: undefined
      }
      close_roll_request: {
        Args: { p_cancel?: boolean; p_request_id: string }
        Returns: undefined
      }
      currency_is_valid: { Args: { c: Json }; Returns: boolean }
      disable_addon: {
        Args: { p_addon_id: string; p_campaign_id: string }
        Returns: undefined
      }
      enable_addon: {
        Args: { p_addon_id: string; p_bundle?: Json; p_campaign_id: string }
        Returns: undefined
      }
      end_wild_magic_surge: { Args: { p_id: string }; Returns: undefined }
      feed_blood_outcome: {
        Args: { p_died: boolean; p_feed_id: string }
        Returns: undefined
      }
      feed_blood_target: {
        Args: { p_character_id: string; p_details: Json }
        Returns: {
          addon_id: string
          blood: string | null
          campaign_id: string
          cap: number
          character_id: string
          created_at: string
          frenzied: boolean
          id: string
          participant_id: string | null
          size: string
          status: string
          victim_name: string
        }
        SetofOptions: {
          from: "*"
          to: "vampire_feeds"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      feed_deep: { Args: { p_feed_id: string }; Returns: undefined }
      feed_end_frenzy: { Args: { p_feed_id: string }; Returns: undefined }
      feed_for_update: {
        Args: { p_feed_id: string }
        Returns: {
          addon_id: string
          blood: string | null
          campaign_id: string
          cap: number
          character_id: string
          created_at: string
          frenzied: boolean
          id: string
          participant_id: string | null
          size: string
          status: string
          victim_name: string
        }
        SetofOptions: {
          from: "*"
          to: "vampire_feeds"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      feed_meter: {
        Args: {
          p_addon_id: string
          p_campaign_id: string
          p_character_id: string
          p_key: string
        }
        Returns: {
          addon_id: string | null
          addon_key: string | null
          all_characters: boolean
          campaign_id: string
          character_ids: string[]
          color: string
          created_at: string
          description: string | null
          enabled: boolean
          icon: string | null
          id: string
          max_value: number
          min_value: number
          name: string
          position: number
          scope: string
          start_value: number
        }
        SetofOptions: {
          from: "*"
          to: "campaign_meters"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      feed_rise: { Args: { p_feed_id: string }; Returns: undefined }
      feed_start: {
        Args: {
          d: Json
          p_ability: Omit<
            Database["public"]["Tables"]["campaign_abilities"]["Row"],
            Database["public"]["Tables"]["campaign_abilities"]["ComputedFields"]
          >
          p_character_id: string
        }
        Returns: undefined
      }
      feed_stop: { Args: { p_feed_id: string }; Returns: undefined }
      feed_victim: {
        Args: {
          p_ability: Omit<
            Database["public"]["Tables"]["campaign_abilities"]["Row"],
            Database["public"]["Tables"]["campaign_abilities"]["ComputedFields"]
          >
          p_character_id: string
          p_details: Json
        }
        Returns: Json
      }
      find_user_id_by_email: { Args: { target_email: string }; Returns: string }
      get_campaign_current_session: {
        Args: { _campaign_id: string }
        Returns: number
      }
      get_campaign_members_with_email: {
        Args: { cid: string }
        Returns: {
          email: string
          id: string
          joined_at: string
          role: string
          user_id: string
        }[]
      }
      get_campaign_roster: {
        Args: { cid: string }
        Returns: {
          display_name: string
          email: string
          id: string
          joined_at: string
          role: string
          user_id: string
        }[]
      }
      get_my_app_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      get_my_app_roles: { Args: Record<PropertyKey, never>; Returns: string[] }
      get_whitelist_signups: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          email: string
          signed_up_at: string
        }[]
      }
      increment_party_stat: {
        Args: { p_amount: number; p_campaign_id: string; p_key: string }
        Returns: undefined
      }
      install_addon_bundle: {
        Args: { p_addon_id: string; p_bundle: Json; p_campaign_id: string }
        Returns: undefined
      }
      install_bundle_ability: {
        Args: {
          ids: Json
          item: Json
          p_addon_id: string
          p_campaign_id: string
          p_position: number
        }
        Returns: string
      }
      install_bundle_meter: {
        Args: {
          item: Json
          p_addon_id: string
          p_campaign_id: string
          p_members: string[]
          p_position: number
        }
        Returns: string
      }
      is_app_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_campaign_dm: { Args: { _campaign_id: string }; Returns: boolean }
      is_campaign_member: { Args: { _campaign_id: string }; Returns: boolean }
      is_email_allowed: { Args: { user_email: string }; Returns: boolean }
      level_up_campaign: { Args: { campaign_id: string }; Returns: undefined }
      mechanics_apply: {
        Args: {
          p_cause: string
          p_character_id: string
          p_fired: string[]
          t: Omit<
            Database["public"]["Tables"]["mechanic_triggers"]["Row"],
            Database["public"]["Tables"]["mechanic_triggers"]["ComputedFields"]
          >
        }
        Returns: string[]
      }
      mechanics_apply_ability: {
        Args: {
          p_ability: Omit<
            Database["public"]["Tables"]["campaign_abilities"]["Row"],
            Database["public"]["Tables"]["campaign_abilities"]["ComputedFields"]
          >
          p_character_id: string
          p_details: Json
        }
        Returns: undefined
      }
      mechanics_apply_effect: {
        Args: {
          p_ability: Omit<
            Database["public"]["Tables"]["campaign_abilities"]["Row"],
            Database["public"]["Tables"]["campaign_abilities"]["ComputedFields"]
          >
          p_character_id: string
          p_details: Json
        }
        Returns: undefined
      }
      mechanics_check_details: {
        Args: {
          p_ability: Omit<
            Database["public"]["Tables"]["campaign_abilities"]["Row"],
            Database["public"]["Tables"]["campaign_abilities"]["ComputedFields"]
          >
          p_details: Json
        }
        Returns: undefined
      }
      mechanics_check_heal: {
        Args: {
          p_ability: Omit<
            Database["public"]["Tables"]["campaign_abilities"]["Row"],
            Database["public"]["Tables"]["campaign_abilities"]["ComputedFields"]
          >
          p_character_id: string
        }
        Returns: undefined
      }
      mechanics_effect_details: {
        Args: {
          p_ability: Omit<
            Database["public"]["Tables"]["campaign_abilities"]["Row"],
            Database["public"]["Tables"]["campaign_abilities"]["ComputedFields"]
          >
          p_character_id: string
          p_details: Json
        }
        Returns: Json
      }
      mechanics_fire: {
        Args: {
          p_ability_id: string
          p_campaign_id: string
          p_character_id: string
          p_event: string
          p_fired: string[]
          p_meter_id: string
          p_new: number
          p_old: number
        }
        Returns: string[]
      }
      mechanics_require: {
        Args: {
          p_ability: Omit<
            Database["public"]["Tables"]["campaign_abilities"]["Row"],
            Database["public"]["Tables"]["campaign_abilities"]["ComputedFields"]
          >
          p_character_id: string
        }
        Returns: undefined
      }
      mechanics_roll: { Args: { p_amount: string }; Returns: number }
      mechanics_set: {
        Args: {
          p_cause: string
          p_character_id: string
          p_fired: string[]
          p_meter_id: string
          p_value: number
        }
        Returns: string[]
      }
      mechanics_spend_slot: {
        Args: { p_character_id: string; p_level: number }
        Returns: undefined
      }
      mechanics_target: {
        Args: {
          p_ability: Omit<
            Database["public"]["Tables"]["campaign_abilities"]["Row"],
            Database["public"]["Tables"]["campaign_abilities"]["ComputedFields"]
          >
          p_character_id: string
          p_details: Json
        }
        Returns: string
      }
      mechanics_use: {
        Args: {
          p_ability: Omit<
            Database["public"]["Tables"]["campaign_abilities"]["Row"],
            Database["public"]["Tables"]["campaign_abilities"]["ComputedFields"]
          >
          p_character_id: string
        }
        Returns: undefined
      }
      mechanics_value: {
        Args: {
          p_character_id: string
          p_meter: Omit<
            Database["public"]["Tables"]["campaign_meters"]["Row"],
            Database["public"]["Tables"]["campaign_meters"]["ComputedFields"]
          >
        }
        Returns: number
      }
      money_of: { Args: { c: Json; v: number }; Returns: Json }
      money_tidy: { Args: { w: Json }; Returns: Json }
      money_value: { Args: { c: Json; w: Json }; Returns: number }
      owns_roll_target: { Args: { p_request_id: string }; Returns: boolean }
      reorder_initiative: {
        Args: { p_encounter_id: string }
        Returns: undefined
      }
      request_roll: {
        Args: {
          p_ability?: string
          p_advantage?: string
          p_campaign_id: string
          p_character_ids: string[]
          p_dc?: number
          p_dice?: string
          p_encounter_id?: string
          p_key?: string
          p_kind: string
          p_message?: string
          p_on_fail?: Json
          p_show_dc?: boolean
          p_skill?: string
        }
        Returns: string
      }
      rest_mechanics: {
        Args: { p_character_id: string; p_kind: string }
        Returns: Json
      }
      roll_request_range: {
        Args: {
          p_req: Omit<
            Database["public"]["Tables"]["roll_requests"]["Row"],
            Database["public"]["Tables"]["roll_requests"]["ComputedFields"]
          >
        }
        Returns: Record<string, unknown>
      }
      search_campaign_candidates: {
        Args: { cid: string; q?: string }
        Returns: {
          display_name: string
          email: string
          invited_roles: string[]
          member_roles: string[]
          user_id: string
        }[]
      }
      set_addon_member: {
        Args: {
          p_addon_id: string
          p_campaign_id: string
          p_character_id: string
          p_member: boolean
        }
        Returns: undefined
      }
      set_addon_rows_enabled: {
        Args: { p_addon_id: string; p_campaign_id: string; p_enabled: boolean }
        Returns: undefined
      }
      set_campaign_session: {
        Args: { p_campaign_id: string; p_session: number }
        Returns: undefined
      }
      set_meter_value: {
        Args: {
          p_character_id?: string
          p_meter_id: string
          p_notes?: string
          p_value: number
        }
        Returns: Json
      }
      set_money: {
        Args: { p_character_id: string; p_expected: Json; p_next: Json }
        Returns: Json
      }
      setup_void_mechanics: {
        Args: { p_campaign_id: string }
        Returns: undefined
      }
      sync_addon_bundle: {
        Args: { p_addon_id: string; p_bundle: Json; p_campaign_id: string }
        Returns: undefined
      }
      tick_encounter_effects: {
        Args: {
          p_encounter_id: string
          p_next: string
          p_prev: string
          p_prev_seq: number
          p_wrapped: boolean
        }
        Returns: undefined
      }
      use_ability: {
        Args: { p_ability_id: string; p_character_id: string; p_details?: Json }
        Returns: Json
      }
      withdraw_ability_request: {
        Args: { p_request_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "dm" | "player"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "dm", "player"],
    },
  },
} as const
