import { Character, ConditionType } from "@/types/character";
import { RollResult, RollMode } from "@/lib/dice";

export interface CombatParticipant {
  id: string;
  characterId: string;
  name: string;
  initiative: number;
  isPC: boolean;
  hp: { current: number; max: number; temp: number };
  ac: number;
  conditions: { type: ConditionType; duration?: number; source?: string }[];
}

export interface AttackParams {
  attackBonus: number;
  damageFormula: string;
  damageType: string;
  mode?: RollMode;
  criticalRange?: number;
}

export interface AttackResult {
  attackRoll: RollResult;
  hit: boolean;
  critical: boolean;
  criticalMiss: boolean;
  damageRoll?: RollResult;
  totalDamage?: number;
  damageType?: string;
}

export interface CheckResult {
  roll: RollResult;
  dc: number;
  success: boolean;
  modifier: number;
}

export interface DamageApplication {
  targetId: string;
  damage: number;
  damageType: string;
  previousHP: number;
  newHP: number;
  unconscious: boolean;
  dead: boolean;
}

export interface CombatAction {
  type: "attack" | "check" | "save" | "damage" | "heal" | "condition" | "other";
  actorId: string;
  targetId?: string;
  description: string;
  result: unknown;
  timestamp: Date;
}
