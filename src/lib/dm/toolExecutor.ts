import { GameState, Enemy } from "@/types/gameState";
import { Character, ConditionType } from "@/types/character";
import { searchRules } from "@/lib/pinecone/operations";
import { NAMESPACES, Namespace } from "@/lib/pinecone/types";
import { rollDice } from "@/lib/dice/roller";
import { awardXP } from "@/lib/firebase/characters";
import { ToolName } from "./tools";

export interface ToolResult {
  success: boolean;
  output: string;
  data?: unknown;
  gameStateUpdate?: Partial<GameState>;
}

type ToolArgs = Record<string, unknown>;

export async function executeToolCall(
  toolName: ToolName,
  args: ToolArgs,
  gameState: GameState,
  campaignId: string
): Promise<ToolResult> {
  switch (toolName) {
    case "rulesLookup":
      return await executeRulesLookup(args, campaignId);
    case "rollDice":
      return executeRollDice(args);
    case "resolveAbilityCheck":
      return executeAbilityCheck(args, gameState);
    case "resolveSavingThrow":
      return executeSavingThrow(args, gameState);
    case "resolveAttack":
      return executeAttack(args);
    case "applyDamage":
      return executeApplyDamage(args, gameState);
    case "applyHealing":
      return executeApplyHealing(args, gameState);
    case "applyCondition":
      return executeApplyCondition(args, gameState);
    case "removeCondition":
      return executeRemoveCondition(args, gameState);
    case "updateScene":
      return executeUpdateScene(args, gameState);
    case "advanceClock":
      return executeAdvanceClock(args, gameState);
    case "awardXP":
      return executeAwardXP(args, gameState, campaignId);
    case "spawnEnemy":
      return executeSpawnEnemy(args, gameState);
    case "enemyAttack":
      return executeEnemyAttack(args, gameState);
    case "recordMoralAction":
      return executeRecordMoralAction(args, gameState, campaignId);
    default:
      return { success: false, output: `Unknown tool: ${toolName}` };
  }
}

async function executeRulesLookup(
  args: ToolArgs,
  campaignId: string
): Promise<ToolResult> {
  const query = args.query as string;
  const namespaceKey = (args.namespace as string) || "rules_public";

  let namespace: Namespace = NAMESPACES.RULES_PUBLIC;
  if (namespaceKey === "story_campaign") namespace = NAMESPACES.STORY_CAMPAIGN;
  else if (namespaceKey === "rule_cards") namespace = NAMESPACES.RULE_CARDS;

  try {
    const results = await searchRules(query, {
      namespace,
      topK: 3,
      filter:
        namespace === NAMESPACES.STORY_CAMPAIGN
          ? { tags: { $in: [campaignId] } }
          : undefined,
    });

    if (results.length === 0) {
      return {
        success: true,
        output: `No rules found for: "${query}"`,
        data: [],
      };
    }

    const formattedResults = results
      .map((r, i) => `[${i + 1}] ${r.title}\n${r.content}`)
      .join("\n\n---\n\n");

    return {
      success: true,
      output: formattedResults,
      data: results,
    };
  } catch (error) {
    return {
      success: false,
      output: `Error searching rules: ${error}`,
    };
  }
}

function executeRollDice(args: ToolArgs): ToolResult {
  const formula = args.formula as string;
  const reason = args.reason as string;

  try {
    const result = rollDice(formula);
    const output = reason
      ? `🎲 ${formula} (${reason}): ${result.total} [${result.rolls.join(
          ", "
        )}]`
      : `🎲 ${formula}: ${result.total} [${result.rolls.join(", ")}]`;

    return {
      success: true,
      output,
      data: result,
    };
  } catch (error) {
    return {
      success: false,
      output: `Invalid dice formula: ${formula}`,
    };
  }
}

function executeAbilityCheck(args: ToolArgs, gameState: GameState): ToolResult {
  const characterName = args.characterName as string;
  const ability = args.ability as string;
  const skill = args.skill as string | undefined;
  const dc = args.dc as number;
  const hasAdvantage = args.advantage as boolean;
  const hasDisadvantage = args.disadvantage as boolean;

  const character = findCharacter(gameState, characterName);
  const modifier = character
    ? getAbilityModifier(
        character.stats[ability as keyof typeof character.stats]
      )
    : 0;

  let roll1 = rollDice("1d20").total;
  let roll2 = rollDice("1d20").total;
  let finalRoll = roll1;

  if (hasAdvantage && !hasDisadvantage) {
    finalRoll = Math.max(roll1, roll2);
  } else if (hasDisadvantage && !hasAdvantage) {
    finalRoll = Math.min(roll1, roll2);
  }

  const total = finalRoll + modifier;
  const success = total >= dc;

  const skillText = skill ? ` (${skill})` : "";
  const advText = hasAdvantage
    ? " con ventaja"
    : hasDisadvantage
    ? " con desventaja"
    : "";

  return {
    success: true,
    output: `🎲 ${characterName} - ${ability.toUpperCase()}${skillText} check${advText}: ${finalRoll} + ${modifier} = ${total} vs DC ${dc} → ${
      success ? "✅ ÉXITO" : "❌ FALLO"
    }`,
    data: { roll: finalRoll, modifier, total, dc, success },
  };
}

function executeSavingThrow(args: ToolArgs, gameState: GameState): ToolResult {
  const characterName = args.characterName as string;
  const ability = args.ability as string;
  const dc = args.dc as number;
  const hasAdvantage = args.advantage as boolean;
  const hasDisadvantage = args.disadvantage as boolean;

  const character = findCharacter(gameState, characterName);
  const modifier = character?.savingThrows?.[ability] ?? 0;

  let roll1 = rollDice("1d20").total;
  let roll2 = rollDice("1d20").total;
  let finalRoll = roll1;

  if (hasAdvantage && !hasDisadvantage) {
    finalRoll = Math.max(roll1, roll2);
  } else if (hasDisadvantage && !hasAdvantage) {
    finalRoll = Math.min(roll1, roll2);
  }

  const total = finalRoll + modifier;
  const success = total >= dc;

  return {
    success: true,
    output: `🎲 ${characterName} - ${ability.toUpperCase()} save: ${finalRoll} + ${modifier} = ${total} vs DC ${dc} → ${
      success ? "✅ ÉXITO" : "❌ FALLO"
    }`,
    data: { roll: finalRoll, modifier, total, dc, success },
  };
}

function executeAttack(args: ToolArgs): ToolResult {
  const attackerName = args.attackerName as string;
  const targetName = args.targetName as string;
  const attackBonus = args.attackBonus as number;
  const targetAC = args.targetAC as number;
  const damageFormula = args.damageFormula as string;
  const damageType = args.damageType as string;
  const hasAdvantage = args.advantage as boolean;
  const hasDisadvantage = args.disadvantage as boolean;

  let roll1 = rollDice("1d20").total;
  let roll2 = rollDice("1d20").total;
  let attackRoll = roll1;

  if (hasAdvantage && !hasDisadvantage) {
    attackRoll = Math.max(roll1, roll2);
  } else if (hasDisadvantage && !hasAdvantage) {
    attackRoll = Math.min(roll1, roll2);
  }

  const isCrit = attackRoll === 20;
  const isCritFail = attackRoll === 1;
  const total = attackRoll + attackBonus;
  const hits = !isCritFail && (isCrit || total >= targetAC);

  let damageResult = { total: 0, rolls: [] as number[] };
  if (hits) {
    damageResult = rollDice(damageFormula);
    if (isCrit) {
      const critDamage = rollDice(damageFormula);
      damageResult.total += critDamage.total;
      damageResult.rolls.push(...critDamage.rolls);
    }
  }

  const critText = isCrit ? " ⚡ CRÍTICO!" : isCritFail ? " 💀 Pifia!" : "";
  const hitText = hits
    ? `IMPACTA por ${damageResult.total} ${damageType}`
    : "FALLA";

  return {
    success: true,
    output: `⚔️ ${attackerName} ataca a ${targetName}: ${attackRoll} + ${attackBonus} = ${total} vs AC ${targetAC} →${critText} ${hitText}`,
    data: {
      attackRoll,
      total,
      hits,
      isCrit,
      damage: damageResult.total,
      damageType,
    },
  };
}

function executeApplyDamage(args: ToolArgs, gameState: GameState): ToolResult {
  const characterName = args.characterName as string;
  const amount = args.amount as number;
  const damageType = args.damageType as string;

  const character = findCharacter(gameState, characterName);
  if (character) {
    const newHp = Math.max(0, character.hp.current - amount);
    const updatedParty = gameState.party.map((c) =>
      c.name.toLowerCase() === characterName.toLowerCase()
        ? { ...c, hp: { ...c.hp, current: newHp } }
        : c
    );

    return {
      success: true,
      output: `💥 ${characterName} recibe ${amount} de daño ${damageType}. HP: ${character.hp.current} → ${newHp}`,
      data: { previousHp: character.hp.current, newHp, amount },
      gameStateUpdate: { party: updatedParty },
    };
  }

  const enemy = findEnemy(gameState, characterName);
  if (enemy) {
    const newHp = Math.max(0, enemy.hp.current - amount);
    const isDead = newHp === 0;
    const xpReward = isDead ? getXPForCR(enemy.cr) : 0;
    const updatedEnemies = isDead
      ? (gameState.enemies || []).filter(
          (e) => e.name.toLowerCase() !== characterName.toLowerCase()
        )
      : (gameState.enemies || []).map((e) =>
          e.name.toLowerCase() === characterName.toLowerCase()
            ? { ...e, hp: { ...e.hp, current: newHp } }
            : e
        );

    const deadText = isDead
      ? ` ☠️ ¡DERROTADO! (Vale ${xpReward} XP - usa awardXP para otorgarlo)`
      : "";

    return {
      success: true,
      output: `💥 ${enemy.name} recibe ${amount} de daño ${damageType}. HP: ${enemy.hp.current} → ${newHp}${deadText}`,
      data: { previousHp: enemy.hp.current, newHp, amount, isDead, xpReward },
      gameStateUpdate: { enemies: updatedEnemies },
    };
  }

  return { success: false, output: `No se encontró: ${characterName}` };
}

function executeApplyHealing(args: ToolArgs, gameState: GameState): ToolResult {
  const characterName = args.characterName as string;
  const amount = args.amount as number;

  const character = findCharacter(gameState, characterName);
  if (!character) {
    return { success: false, output: `Character not found: ${characterName}` };
  }

  const newHp = Math.min(character.hp.max, character.hp.current + amount);
  const updatedParty = gameState.party.map((c) =>
    c.name === characterName ? { ...c, hp: { ...c.hp, current: newHp } } : c
  );

  return {
    success: true,
    output: `💚 ${characterName} recupera ${amount} HP. HP: ${character.hp.current} → ${newHp}`,
    data: { previousHp: character.hp.current, newHp, amount },
    gameStateUpdate: { party: updatedParty },
  };
}

function executeApplyCondition(
  args: ToolArgs,
  gameState: GameState
): ToolResult {
  const characterName = args.characterName as string;
  const condition = args.condition as ConditionType;
  const duration = args.duration as number | undefined;
  const source = args.source as string | undefined;

  const character = findCharacter(gameState, characterName);
  if (!character) {
    return { success: false, output: `Character not found: ${characterName}` };
  }

  const newCondition = { type: condition, duration, source };
  const updatedParty = gameState.party.map((c) =>
    c.name === characterName
      ? { ...c, conditions: [...c.conditions, newCondition] }
      : c
  );

  return {
    success: true,
    output: `⚠️ ${characterName} está ahora ${condition}${
      source ? ` (${source})` : ""
    }`,
    gameStateUpdate: { party: updatedParty },
  };
}

function executeRemoveCondition(
  args: ToolArgs,
  gameState: GameState
): ToolResult {
  const characterName = args.characterName as string;
  const condition = args.condition as string;

  const character = findCharacter(gameState, characterName);
  if (!character) {
    return { success: false, output: `Character not found: ${characterName}` };
  }

  const updatedParty = gameState.party.map((c) =>
    c.name === characterName
      ? {
          ...c,
          conditions: c.conditions.filter((cond) => cond.type !== condition),
        }
      : c
  );

  return {
    success: true,
    output: `✅ ${characterName} ya no está ${condition}`,
    gameStateUpdate: { party: updatedParty },
  };
}

function executeUpdateScene(args: ToolArgs, gameState: GameState): ToolResult {
  const locationName = args.locationName as string;
  const timeOfDay = args.timeOfDay as
    | GameState["scene"]["timeOfDay"]
    | undefined;
  const threatLevel = args.threatLevel as
    | GameState["scene"]["threatLevel"]
    | undefined;
  const description = args.description as string | undefined;

  const updatedScene = {
    ...gameState.scene,
    locationName,
    ...(timeOfDay && { timeOfDay }),
    ...(threatLevel && { threatLevel }),
    ...(description && { description }),
  };

  return {
    success: true,
    output: `📍 Escena actualizada: ${locationName}${
      timeOfDay ? ` (${timeOfDay})` : ""
    }`,
    gameStateUpdate: { scene: updatedScene },
  };
}

function executeAdvanceClock(args: ToolArgs, gameState: GameState): ToolResult {
  const clockName = args.clockName as string;
  const segments = args.segments as number;

  const clock = gameState.clocks.find(
    (c) => c.name.toLowerCase() === clockName.toLowerCase()
  );

  if (!clock) {
    return { success: false, output: `Clock not found: ${clockName}` };
  }

  const newFilled = Math.max(
    0,
    Math.min(clock.segments, clock.filled + segments)
  );
  const updatedClocks = gameState.clocks.map((c) =>
    c.name.toLowerCase() === clockName.toLowerCase()
      ? { ...c, filled: newFilled }
      : c
  );

  const direction = segments > 0 ? "avanza" : "retrocede";
  const isFull = newFilled === clock.segments;

  return {
    success: true,
    output: `⏰ ${clock.name} ${direction}: ${clock.filled} → ${newFilled}/${
      clock.segments
    }${isFull ? " ¡COMPLETO!" : ""}`,
    gameStateUpdate: { clocks: updatedClocks },
  };
}

function findCharacter(
  gameState: GameState,
  name: string
): Character | undefined {
  return gameState.party.find(
    (c) => c.name.toLowerCase() === name.toLowerCase()
  );
}

function getAbilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

interface XPAward {
  characterName: string;
  amount: number;
}

async function executeAwardXP(
  args: ToolArgs,
  gameState: GameState,
  campaignId: string
): Promise<ToolResult> {
  const awards = args.awards as XPAward[];
  const reason = args.reason as string;

  const results: string[] = [];
  const updatedParty = [...gameState.party];

  for (const award of awards) {
    const result = await awardXP(campaignId, award.characterName, award.amount);

    if (result.success) {
      results.push(
        `${award.characterName}: +${award.amount} XP (Total: ${result.newTotal})`
      );

      const partyIndex = updatedParty.findIndex(
        (c) => c.name.toLowerCase() === award.characterName.toLowerCase()
      );
      if (partyIndex !== -1) {
        updatedParty[partyIndex] = {
          ...updatedParty[partyIndex],
          xp: result.newTotal,
        };
      }
    } else {
      results.push(`${award.characterName}: No encontrado`);
    }
  }

  return {
    success: true,
    output: `🏆 XP otorgado (${reason}):\n${results.join("\n")}`,
    data: { awards, reason },
    gameStateUpdate: { party: updatedParty },
  };
}

function findEnemy(gameState: GameState, name: string): Enemy | undefined {
  return (gameState.enemies || []).find(
    (e) => e.name.toLowerCase() === name.toLowerCase()
  );
}

const CR_TO_XP: Record<number, number> = {
  0: 10,
  0.125: 25,
  0.25: 50,
  0.5: 100,
  1: 200,
  2: 450,
  3: 700,
  4: 1100,
  5: 1800,
  6: 2300,
  7: 2900,
  8: 3900,
  9: 5000,
  10: 5900,
  11: 7200,
  12: 8400,
  13: 10000,
  14: 11500,
  15: 13000,
  16: 15000,
  17: 18000,
  18: 20000,
  19: 22000,
  20: 25000,
};

function getXPForCR(cr: number): number {
  return CR_TO_XP[cr] || Math.round(cr * 200);
}

function executeSpawnEnemy(args: ToolArgs, gameState: GameState): ToolResult {
  const name = args.name as string;
  const hp = args.hp as number;
  const ac = args.ac as number;
  const attackBonus = args.attackBonus as number;
  const damage = args.damage as string;
  const damageType = args.damageType as string;
  const cr = (args.cr as number) || 1;

  const xp = getXPForCR(cr);

  const newEnemy: Enemy = {
    id: crypto.randomUUID(),
    name,
    hp: { current: hp, max: hp },
    ac,
    attackBonus,
    damage,
    damageType,
    cr,
  };

  const updatedEnemies = [...(gameState.enemies || []), newEnemy];

  return {
    success: true,
    output: `⚔️ Aparece: ${name} (CR ${cr}, XP: ${xp}, HP: ${hp}, AC: ${ac}, Ataque: +${attackBonus}, Daño: ${damage} ${damageType})`,
    data: newEnemy,
    gameStateUpdate: { enemies: updatedEnemies },
  };
}

function executeEnemyAttack(args: ToolArgs, gameState: GameState): ToolResult {
  const enemyName = args.enemyName as string;
  const targetName = args.targetName as string;

  const enemy = findEnemy(gameState, enemyName);
  if (!enemy) {
    return { success: false, output: `Enemigo no encontrado: ${enemyName}` };
  }

  const target = findCharacter(gameState, targetName);
  if (!target) {
    return { success: false, output: `Objetivo no encontrado: ${targetName}` };
  }

  const attackRoll = rollDice("1d20").total;
  const total = attackRoll + enemy.attackBonus;
  const isCrit = attackRoll === 20;
  const isCritFail = attackRoll === 1;
  const hits = !isCritFail && (isCrit || total >= target.ac);

  let damageResult = { total: 0, rolls: [] as number[] };
  let newHp = target.hp.current;

  if (hits) {
    damageResult = rollDice(enemy.damage);
    if (isCrit) {
      const critDamage = rollDice(enemy.damage);
      damageResult.total += critDamage.total;
      damageResult.rolls.push(...critDamage.rolls);
    }
    newHp = Math.max(0, target.hp.current - damageResult.total);
  }

  const updatedParty = gameState.party.map((c) =>
    c.name.toLowerCase() === targetName.toLowerCase()
      ? { ...c, hp: { ...c.hp, current: newHp } }
      : c
  );

  const critText = isCrit ? " ⚡ ¡CRÍTICO!" : isCritFail ? " 💀 ¡Pifia!" : "";
  const hitText = hits
    ? `¡IMPACTA! ${damageResult.total} de daño ${enemy.damageType}. HP de ${target.name}: ${target.hp.current} → ${newHp}`
    : "¡FALLA!";

  return {
    success: true,
    output: `🗡️ ${enemy.name} ataca a ${target.name}: ${attackRoll}+${enemy.attackBonus}=${total} vs AC ${target.ac} →${critText} ${hitText}`,
    data: {
      attackRoll,
      total,
      hits,
      isCrit,
      damage: damageResult.total,
      targetHp: newHp,
    },
    gameStateUpdate: hits ? { party: updatedParty } : undefined,
  };
}

async function executeRecordMoralAction(
  args: ToolArgs,
  gameState: GameState,
  campaignId: string
): Promise<ToolResult> {
  const characterName = args.characterName as string;
  const description = args.description as string;
  const actionType = args.actionType as "good" | "evil" | "lawful" | "chaotic";
  const severity = args.severity as "minor" | "moderate" | "major";
  const xpModifier = (args.xpModifier as number) || 0;

  const character = findCharacter(gameState, characterName);
  if (!character) {
    return {
      success: false,
      output: `Personaje no encontrado: ${characterName}`,
    };
  }

  const alignment = character.alignment || "true-neutral";
  const isGoodAligned = alignment.includes("good");
  const isEvilAligned = alignment.includes("evil");
  const isLawfulAligned = alignment.includes("lawful");
  const isChaoticAligned = alignment.includes("chaotic");

  let consequence = "";
  let alignmentWarning = "";

  if (actionType === "evil" && isGoodAligned) {
    alignmentWarning = "⚠️ Esta acción va contra tu alineación de Bien.";
    if (severity === "major") {
      alignmentWarning += " Tu alineación podría cambiar si continúas.";
    }
  } else if (actionType === "good" && isEvilAligned) {
    alignmentWarning = "⚠️ Esta acción va contra tu alineación de Mal.";
  } else if (actionType === "chaotic" && isLawfulAligned) {
    alignmentWarning = "⚠️ Esta acción va contra tu alineación Legal.";
  } else if (actionType === "lawful" && isChaoticAligned) {
    alignmentWarning = "⚠️ Esta acción va contra tu alineación Caótica.";
  }

  if (xpModifier !== 0) {
    if (xpModifier < 0) {
      consequence = `📉 Pierdes ${Math.abs(xpModifier)} XP por esta acción.`;
    } else {
      consequence = `📈 Ganas ${xpModifier} XP por esta acción virtuosa.`;
    }

    if (xpModifier !== 0) {
      await awardXP(campaignId, characterName, xpModifier);
    }
  }

  const updatedParty = gameState.party.map((c) => {
    if (c.name.toLowerCase() === characterName.toLowerCase()) {
      const currentXP = c.xp || 0;
      const moralActions = c.moralActions || [];
      return {
        ...c,
        xp: Math.max(0, currentXP + xpModifier),
        moralActions: [
          ...moralActions,
          { description, type: actionType, severity, timestamp: new Date() },
        ],
      };
    }
    return c;
  });

  const severityEmoji =
    severity === "major" ? "🔴" : severity === "moderate" ? "🟡" : "🟢";
  const typeEmoji =
    actionType === "good"
      ? "😇"
      : actionType === "evil"
      ? "😈"
      : actionType === "lawful"
      ? "⚖️"
      : "🌀";

  return {
    success: true,
    output: `${severityEmoji}${typeEmoji} Acción moral registrada para ${characterName}: "${description}" (${actionType}, ${severity})${
      alignmentWarning ? `\n${alignmentWarning}` : ""
    }${consequence ? `\n${consequence}` : ""}`,
    data: { actionType, severity, xpModifier, alignmentWarning },
    gameStateUpdate: { party: updatedParty },
  };
}
