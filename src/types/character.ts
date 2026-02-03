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

export type Alignment =
  | "lawful-good"
  | "neutral-good"
  | "chaotic-good"
  | "lawful-neutral"
  | "true-neutral"
  | "chaotic-neutral"
  | "lawful-evil"
  | "neutral-evil"
  | "chaotic-evil";

export interface MoralAction {
  description: string;
  type: "good" | "evil" | "lawful" | "chaotic";
  severity: "minor" | "moderate" | "major";
  timestamp: Date;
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
  sheetMarkdown?: string;
  isIngested?: boolean;
  xp?: number;
  alignment?: Alignment;
  moralActions?: MoralAction[];
}
