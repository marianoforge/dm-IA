import { CharacterStats, HitPoints } from "@/types/character";

interface ParsedCharacter {
  name?: string;
  class?: string;
  race?: string;
  level?: number;
  stats: CharacterStats;
  hp: HitPoints;
  ac: number;
  speed: number;
}

export function parseCharacterSheet(markdown: string): ParsedCharacter {
  const result: ParsedCharacter = {
    stats: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    hp: { current: 10, max: 10, temp: 0 },
    ac: 10,
    speed: 30,
  };

  const lines = markdown.split("\n");

  for (const line of lines) {
    const lower = line.toLowerCase();

    // Parse name from # header
    if (line.startsWith("# ") && !result.name) {
      result.name = line.slice(2).trim();
    }

    // Parse class & level
    const classMatch = line.match(
      /class\s*[&:]\s*level[:\s]*([a-z]+)\s*(\d+)/i
    );
    if (classMatch) {
      result.class = classMatch[1];
      result.level = parseInt(classMatch[2], 10);
    }

    // Parse species/race
    const raceMatch = line.match(/species[:\s]*([a-z]+)/i);
    if (raceMatch) {
      result.race = raceMatch[1];
    }

    // Parse ability scores from table format: | Strength | 16 | +3 |
    const abilityMatch = line.match(
      /\|\s*(strength|dexterity|constitution|intelligence|wisdom|charisma)\s*\|\s*(\d+)\s*\|/i
    );
    if (abilityMatch) {
      const ability = abilityMatch[1].toLowerCase();
      const score = parseInt(abilityMatch[2], 10);

      if (ability === "strength") result.stats.str = score;
      else if (ability === "dexterity") result.stats.dex = score;
      else if (ability === "constitution") result.stats.con = score;
      else if (ability === "intelligence") result.stats.int = score;
      else if (ability === "wisdom") result.stats.wis = score;
      else if (ability === "charisma") result.stats.cha = score;
    }

    // Parse AC
    const acMatch = line.match(/armor\s*class[:\s]*(\d+)/i);
    if (acMatch) {
      result.ac = parseInt(acMatch[1], 10);
    }

    // Parse HP
    const hpMatch = line.match(/max\s*hp[:\s]*(\d+)/i);
    if (hpMatch) {
      const maxHp = parseInt(hpMatch[1], 10);
      result.hp = { current: maxHp, max: maxHp, temp: 0 };
    }

    // Parse Speed
    const speedMatch = line.match(/speed[:\s]*(\d+)\s*ft/i);
    if (speedMatch) {
      result.speed = parseInt(speedMatch[1], 10);
    }
  }

  return result;
}
