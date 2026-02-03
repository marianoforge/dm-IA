export type CharacterSource = "ddb" | "manual";

export interface CharacterStats {
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
}

export interface HitPoints {
  current: number;
  max: number;
  temp: number;
}

export interface Resource {
  id: string;
  name: string;
  current: number;
  max: number;
}

export interface SpellSlot {
  level: number;
  current: number;
  max: number;
}

export type ConditionType =
  | "blinded"
  | "charmed"
  | "deafened"
  | "exhaustion"
  | "frightened"
  | "grappled"
  | "incapacitated"
  | "invisible"
  | "paralyzed"
  | "petrified"
  | "poisoned"
  | "prone"
  | "restrained"
  | "stunned"
  | "unconscious";

export interface Condition {
  type: ConditionType;
  duration?: number;
  source?: string;
}

export interface Character {
  id: string;
  name: string;
  isPC: boolean;
  level?: number;
  class?: string;
  race?: string;
  stats: CharacterStats;
  hp: HitPoints;
  ac: number;
  speed: number;
  skills: Record<string, number>;
  savingThrows: Record<string, number>;
  spellSlots: SpellSlot[];
  resources: Resource[];
  conditions: Condition[];
  source: CharacterSource;
  notes?: string;
}
