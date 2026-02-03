import { Character, ConditionType } from "@/types/character";
import { rollDice, rollWithModifier, getModifier, RollMode } from "@/lib/dice";
import {
  AttackParams,
  AttackResult,
  CheckResult,
  DamageApplication,
} from "./types";

export function resolveAttack(
  attacker: Character,
  target: Character,
  params: AttackParams
): AttackResult {
  const {
    attackBonus,
    damageFormula,
    damageType,
    mode = "normal",
    criticalRange = 20,
  } = params;

  const attackRoll = rollWithModifier(attackBonus, mode);
  const naturalRoll = attackRoll.rolls[0];

  const critical = naturalRoll >= criticalRange;
  const criticalMiss = naturalRoll === 1;

  const hit = !criticalMiss && (critical || attackRoll.total >= target.ac);

  if (!hit) {
    return {
      attackRoll,
      hit: false,
      critical: false,
      criticalMiss,
    };
  }

  let damageRoll = rollDice(damageFormula);

  if (critical) {
    const extraDamage = rollDice(damageFormula);
    damageRoll = {
      ...damageRoll,
      rolls: [...damageRoll.rolls, ...extraDamage.rolls],
      total: damageRoll.total + extraDamage.total - damageRoll.modifier,
    };
  }

  return {
    attackRoll,
    hit: true,
    critical,
    criticalMiss: false,
    damageRoll,
    totalDamage: damageRoll.total,
    damageType,
  };
}

export function resolveCheck(
  character: Character,
  skill: string,
  dc: number,
  mode: RollMode = "normal"
): CheckResult {
  const skillMod = character.skills[skill] || 0;
  const roll = rollWithModifier(skillMod, mode);

  return {
    roll,
    dc,
    success: roll.total >= dc,
    modifier: skillMod,
  };
}

export function resolveSavingThrow(
  character: Character,
  ability: keyof Character["stats"],
  dc: number,
  mode: RollMode = "normal"
): CheckResult {
  const abilityMod = getModifier(character.stats[ability]);
  const saveMod = character.savingThrows[ability] ?? abilityMod;
  const roll = rollWithModifier(saveMod, mode);

  return {
    roll,
    dc,
    success: roll.total >= dc,
    modifier: saveMod,
  };
}

export function applyDamage(
  character: Character,
  amount: number,
  damageType: string
): DamageApplication {
  const previousHP = character.hp.current;

  let remainingDamage = amount;
  let newTemp = character.hp.temp;
  let newCurrent = character.hp.current;

  if (newTemp > 0) {
    if (remainingDamage >= newTemp) {
      remainingDamage -= newTemp;
      newTemp = 0;
    } else {
      newTemp -= remainingDamage;
      remainingDamage = 0;
    }
  }

  newCurrent = Math.max(0, newCurrent - remainingDamage);

  const unconscious = newCurrent === 0;
  const dead = newCurrent === 0 && amount >= previousHP + character.hp.max;

  return {
    targetId: character.id,
    damage: amount,
    damageType,
    previousHP,
    newHP: newCurrent,
    unconscious,
    dead,
  };
}

export function applyHealing(
  character: Character,
  amount: number
): { previousHP: number; newHP: number } {
  const previousHP = character.hp.current;
  const newHP = Math.min(character.hp.max, previousHP + amount);

  return { previousHP, newHP };
}

export function applyCondition(
  character: Character,
  conditionType: ConditionType,
  duration?: number,
  source?: string
): Character["conditions"] {
  const existingIndex = character.conditions.findIndex(
    (c) => c.type === conditionType
  );

  if (existingIndex >= 0) {
    const updated = [...character.conditions];
    updated[existingIndex] = { type: conditionType, duration, source };
    return updated;
  }

  return [...character.conditions, { type: conditionType, duration, source }];
}

export function removeCondition(
  character: Character,
  conditionType: ConditionType
): Character["conditions"] {
  return character.conditions.filter((c) => c.type !== conditionType);
}

export function hasCondition(
  character: Character,
  conditionType: ConditionType
): boolean {
  return character.conditions.some((c) => c.type === conditionType);
}

export function isIncapacitated(character: Character): boolean {
  const incapacitatingConditions: ConditionType[] = [
    "incapacitated",
    "paralyzed",
    "petrified",
    "stunned",
    "unconscious",
  ];

  return character.conditions.some((c) =>
    incapacitatingConditions.includes(c.type)
  );
}
