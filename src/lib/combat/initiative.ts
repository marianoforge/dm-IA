import { Character } from "@/types/character";
import { rollDice, getModifier } from "@/lib/dice";
import { CombatParticipant } from "./types";
import { InitiativeEntry, CombatState } from "@/types/gameState";

export function rollInitiative(character: Character): number {
  const dexMod = getModifier(character.stats.dex);
  const roll = rollDice(`1d20+${dexMod}`);
  return roll.total;
}

export function createInitiativeEntry(
  character: Character,
  initiative?: number
): InitiativeEntry {
  return {
    characterId: character.id,
    name: character.name,
    initiative: initiative ?? rollInitiative(character),
    isPC: character.isPC,
  };
}

export function sortByInitiative(
  entries: InitiativeEntry[]
): InitiativeEntry[] {
  return [...entries].sort((a, b) => {
    if (b.initiative !== a.initiative) {
      return b.initiative - a.initiative;
    }
    if (a.isPC !== b.isPC) {
      return a.isPC ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });
}

export function createCombatState(participants: Character[]): CombatState {
  const entries = participants.map((p) => createInitiativeEntry(p));
  const sorted = sortByInitiative(entries);

  return {
    round: 1,
    turnIndex: 0,
    initiativeOrder: sorted,
    effects: [],
  };
}

export function advanceTurn(combat: CombatState): CombatState {
  const nextIndex = combat.turnIndex + 1;

  if (nextIndex >= combat.initiativeOrder.length) {
    return {
      ...combat,
      round: combat.round + 1,
      turnIndex: 0,
      effects: tickEffects(combat.effects),
    };
  }

  return {
    ...combat,
    turnIndex: nextIndex,
  };
}

export function previousTurn(combat: CombatState): CombatState {
  if (combat.turnIndex > 0) {
    return {
      ...combat,
      turnIndex: combat.turnIndex - 1,
    };
  }

  if (combat.round > 1) {
    return {
      ...combat,
      round: combat.round - 1,
      turnIndex: combat.initiativeOrder.length - 1,
    };
  }

  return combat;
}

function tickEffects(effects: CombatState["effects"]): CombatState["effects"] {
  return effects
    .map((effect) => ({
      ...effect,
      duration: effect.duration - 1,
    }))
    .filter((effect) => effect.duration > 0);
}

export function getCurrentTurn(combat: CombatState): InitiativeEntry | null {
  return combat.initiativeOrder[combat.turnIndex] || null;
}

export function addToCombat(
  combat: CombatState,
  character: Character,
  initiative?: number
): CombatState {
  const entry = createInitiativeEntry(character, initiative);
  const newOrder = sortByInitiative([...combat.initiativeOrder, entry]);

  const currentChar = combat.initiativeOrder[combat.turnIndex];
  const newIndex = newOrder.findIndex(
    (e) => e.characterId === currentChar?.characterId
  );

  return {
    ...combat,
    initiativeOrder: newOrder,
    turnIndex: newIndex >= 0 ? newIndex : 0,
  };
}

export function removeFromCombat(
  combat: CombatState,
  characterId: string
): CombatState {
  const currentChar = combat.initiativeOrder[combat.turnIndex];
  const newOrder = combat.initiativeOrder.filter(
    (e) => e.characterId !== characterId
  );

  if (newOrder.length === 0) {
    return {
      ...combat,
      initiativeOrder: [],
      turnIndex: 0,
    };
  }

  let newIndex = newOrder.findIndex(
    (e) => e.characterId === currentChar?.characterId
  );

  if (newIndex < 0) {
    newIndex = Math.min(combat.turnIndex, newOrder.length - 1);
  }

  return {
    ...combat,
    initiativeOrder: newOrder,
    turnIndex: newIndex,
  };
}
