import { Character } from "./character";
import { Clock } from "./clock";

export interface Scene {
  locationId: string;
  locationName: string;
  timeOfDay: "dawn" | "morning" | "noon" | "afternoon" | "dusk" | "night";
  threatLevel: "safe" | "moderate" | "dangerous" | "deadly";
  description?: string;
}

export interface NPC {
  id: string;
  name: string;
  cardRef?: string;
  disposition: "friendly" | "neutral" | "hostile";
  notes?: string;
}

export interface Enemy {
  id: string;
  name: string;
  hp: { current: number; max: number };
  ac: number;
  attackBonus: number;
  damage: string;
  damageType: string;
  cr: number;
  description?: string;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  status: "active" | "completed" | "failed";
  objectives: QuestObjective[];
}

export interface QuestObjective {
  id: string;
  description: string;
  completed: boolean;
}

export interface CombatEffect {
  id: string;
  name: string;
  targetId: string;
  duration: number;
  endCondition?: string;
}

export interface InitiativeEntry {
  characterId: string;
  name: string;
  initiative: number;
  isPC: boolean;
}

export interface CombatState {
  round: number;
  turnIndex: number;
  initiativeOrder: InitiativeEntry[];
  effects: CombatEffect[];
}

export interface GameState {
  scene: Scene;
  party: Character[];
  npcs: NPC[];
  enemies: Enemy[];
  combat: CombatState | null;
  clocks: Clock[];
  cluesFound: string[];
  quests: Quest[];
  inventoryRefs: string[];
}

export function createEmptyGameState(): GameState {
  return {
    scene: {
      locationId: "",
      locationName: "Unknown",
      timeOfDay: "morning",
      threatLevel: "safe",
    },
    party: [],
    npcs: [],
    enemies: [],
    combat: null,
    clocks: [],
    cluesFound: [],
    quests: [],
    inventoryRefs: [],
  };
}
