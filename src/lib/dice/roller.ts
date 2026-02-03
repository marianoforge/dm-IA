import { RollMode, RollResult } from "./types";
import { parseFormula, formatFormula } from "./parser";

function rollSingleDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

function rollDiceSet(count: number, sides: number): number[] {
  const rolls: number[] = [];
  for (let i = 0; i < count; i++) {
    rolls.push(rollSingleDie(sides));
  }
  return rolls;
}

export function rollDice(
  formula: string,
  mode: RollMode = "normal"
): RollResult {
  const parsed = parseFormula(formula);
  const normalizedFormula = formatFormula(parsed);

  let allRolls: number[] = [];
  let discarded: number[] = [];

  const isD20Roll =
    parsed.dice.length === 1 &&
    parsed.dice[0].count === 1 &&
    parsed.dice[0].sides === 20;

  if (isD20Roll && mode !== "normal") {
    const roll1 = rollSingleDie(20);
    const roll2 = rollSingleDie(20);

    if (mode === "advantage") {
      allRolls = [Math.max(roll1, roll2)];
      discarded = [Math.min(roll1, roll2)];
    } else {
      allRolls = [Math.min(roll1, roll2)];
      discarded = [Math.max(roll1, roll2)];
    }
  } else {
    for (const die of parsed.dice) {
      allRolls.push(...rollDiceSet(die.count, die.sides));
    }
  }

  const rollsSum = allRolls.reduce((sum, roll) => sum + roll, 0);
  const total = rollsSum + parsed.modifier;

  const criticalHit = isD20Roll && allRolls[0] === 20;
  const criticalMiss = isD20Roll && allRolls[0] === 1;

  return {
    formula: normalizedFormula,
    rolls: allRolls,
    modifier: parsed.modifier,
    total,
    mode,
    discarded: discarded.length > 0 ? discarded : undefined,
    criticalHit,
    criticalMiss,
  };
}

export function rollD20(mode: RollMode = "normal"): RollResult {
  return rollDice("1d20", mode);
}

export function rollWithModifier(
  modifier: number,
  mode: RollMode = "normal"
): RollResult {
  const formula = modifier >= 0 ? `1d20+${modifier}` : `1d20${modifier}`;
  return rollDice(formula, mode);
}

export function getModifier(abilityScore: number): number {
  return Math.floor((abilityScore - 10) / 2);
}

export function getProficiencyBonus(level: number): number {
  return Math.ceil(level / 4) + 1;
}
