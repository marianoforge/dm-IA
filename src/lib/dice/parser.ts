import { ParsedFormula, DiceRoll } from "./types";

const DICE_REGEX = /(\d*)d(\d+)/gi;
const MODIFIER_REGEX = /([+-]\d+)(?!d)/g;

export function parseFormula(formula: string): ParsedFormula {
  const normalizedFormula = formula.replace(/\s+/g, "").toLowerCase();

  const dice: DiceRoll[] = [];
  let match: RegExpExecArray | null;

  const diceRegex = new RegExp(DICE_REGEX.source, "gi");
  while ((match = diceRegex.exec(normalizedFormula)) !== null) {
    const count = match[1] ? parseInt(match[1], 10) : 1;
    const sides = parseInt(match[2], 10);

    if (count > 0 && sides > 0) {
      dice.push({ count, sides });
    }
  }

  let modifier = 0;
  const modifierRegex = new RegExp(MODIFIER_REGEX.source, "g");
  while ((match = modifierRegex.exec(normalizedFormula)) !== null) {
    modifier += parseInt(match[1], 10);
  }

  return { dice, modifier };
}

export function formatFormula(parsed: ParsedFormula): string {
  const diceParts = parsed.dice.map((d) => `${d.count}d${d.sides}`);
  const modifierPart =
    parsed.modifier !== 0
      ? parsed.modifier > 0
        ? `+${parsed.modifier}`
        : `${parsed.modifier}`
      : "";

  return diceParts.join("+") + modifierPart || "0";
}
