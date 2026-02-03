export type RollMode = "normal" | "advantage" | "disadvantage";

export interface DiceRoll {
  count: number;
  sides: number;
}

export interface RollResult {
  formula: string;
  rolls: number[];
  modifier: number;
  total: number;
  mode: RollMode;
  discarded?: number[];
  criticalHit?: boolean;
  criticalMiss?: boolean;
}

export interface ParsedFormula {
  dice: DiceRoll[];
  modifier: number;
}
