import { ChatCompletionTool } from "openai/resources/chat/completions";

export const DM_TOOLS: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "rulesLookup",
      description:
        "Search for D&D rules in the knowledge base. Use when you need to verify a rule, mechanic, or spell effect.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "The rule or mechanic to search for",
          },
          namespace: {
            type: "string",
            enum: ["rules_public", "story_campaign", "rule_cards"],
            description:
              "Which namespace to search: rules_public for SRD, story_campaign for adventure/characters, rule_cards for custom rules",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "rollDice",
      description:
        "Roll dice using standard D&D notation. Use for any random outcome.",
      parameters: {
        type: "object",
        properties: {
          formula: {
            type: "string",
            description: "Dice formula like 1d20, 2d6+3, 1d20+5",
          },
          reason: {
            type: "string",
            description: "Why this roll is being made",
          },
        },
        required: ["formula"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "resolveAbilityCheck",
      description: "Resolve an ability check or skill check for a character.",
      parameters: {
        type: "object",
        properties: {
          characterName: {
            type: "string",
            description: "Name of the character making the check",
          },
          ability: {
            type: "string",
            enum: ["str", "dex", "con", "int", "wis", "cha"],
            description: "The ability being tested",
          },
          skill: {
            type: "string",
            description:
              "Optional skill name (e.g., 'Athletics', 'Perception')",
          },
          dc: {
            type: "number",
            description: "Difficulty Class for the check",
          },
          advantage: {
            type: "boolean",
            description: "Whether the check has advantage",
          },
          disadvantage: {
            type: "boolean",
            description: "Whether the check has disadvantage",
          },
        },
        required: ["characterName", "ability", "dc"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "resolveSavingThrow",
      description: "Resolve a saving throw for a character.",
      parameters: {
        type: "object",
        properties: {
          characterName: {
            type: "string",
            description: "Name of the character making the save",
          },
          ability: {
            type: "string",
            enum: ["str", "dex", "con", "int", "wis", "cha"],
            description: "The ability for the saving throw",
          },
          dc: {
            type: "number",
            description: "Difficulty Class for the save",
          },
          advantage: {
            type: "boolean",
            description: "Whether the save has advantage",
          },
          disadvantage: {
            type: "boolean",
            description: "Whether the save has disadvantage",
          },
        },
        required: ["characterName", "ability", "dc"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "resolveAttack",
      description: "Resolve an attack roll and damage.",
      parameters: {
        type: "object",
        properties: {
          attackerName: {
            type: "string",
            description: "Name of the attacker",
          },
          targetName: {
            type: "string",
            description: "Name of the target",
          },
          attackBonus: {
            type: "number",
            description: "Attack bonus to add to the d20 roll",
          },
          targetAC: {
            type: "number",
            description: "Target's Armor Class",
          },
          damageFormula: {
            type: "string",
            description: "Damage dice formula (e.g., '1d8+3')",
          },
          damageType: {
            type: "string",
            description: "Type of damage (e.g., 'slashing', 'fire')",
          },
          advantage: {
            type: "boolean",
            description: "Whether the attack has advantage",
          },
          disadvantage: {
            type: "boolean",
            description: "Whether the attack has disadvantage",
          },
        },
        required: [
          "attackerName",
          "targetName",
          "attackBonus",
          "targetAC",
          "damageFormula",
          "damageType",
        ],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "applyDamage",
      description: "Apply damage to a character, updating their HP.",
      parameters: {
        type: "object",
        properties: {
          characterName: {
            type: "string",
            description: "Name of the character taking damage",
          },
          amount: {
            type: "number",
            description: "Amount of damage to apply",
          },
          damageType: {
            type: "string",
            description: "Type of damage",
          },
        },
        required: ["characterName", "amount", "damageType"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "applyHealing",
      description: "Apply healing to a character, restoring HP.",
      parameters: {
        type: "object",
        properties: {
          characterName: {
            type: "string",
            description: "Name of the character receiving healing",
          },
          amount: {
            type: "number",
            description: "Amount of HP to restore",
          },
        },
        required: ["characterName", "amount"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "applyCondition",
      description: "Apply a condition to a character.",
      parameters: {
        type: "object",
        properties: {
          characterName: {
            type: "string",
            description: "Name of the character",
          },
          condition: {
            type: "string",
            enum: [
              "blinded",
              "charmed",
              "deafened",
              "exhaustion",
              "frightened",
              "grappled",
              "incapacitated",
              "invisible",
              "paralyzed",
              "petrified",
              "poisoned",
              "prone",
              "restrained",
              "stunned",
              "unconscious",
            ],
            description: "The condition to apply",
          },
          duration: {
            type: "number",
            description: "Duration in rounds (0 for indefinite)",
          },
          source: {
            type: "string",
            description: "What caused this condition",
          },
        },
        required: ["characterName", "condition"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "removeCondition",
      description: "Remove a condition from a character.",
      parameters: {
        type: "object",
        properties: {
          characterName: {
            type: "string",
            description: "Name of the character",
          },
          condition: {
            type: "string",
            description: "The condition to remove",
          },
        },
        required: ["characterName", "condition"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "updateScene",
      description: "Update the current scene description.",
      parameters: {
        type: "object",
        properties: {
          locationName: {
            type: "string",
            description: "Name of the location",
          },
          timeOfDay: {
            type: "string",
            enum: ["dawn", "morning", "noon", "afternoon", "dusk", "night"],
            description: "Time of day",
          },
          threatLevel: {
            type: "string",
            enum: ["safe", "moderate", "dangerous", "deadly"],
            description: "Current threat level",
          },
          description: {
            type: "string",
            description: "Description of the scene",
          },
        },
        required: ["locationName"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "advanceClock",
      description: "Fill or unfill segments of a progress clock.",
      parameters: {
        type: "object",
        properties: {
          clockName: {
            type: "string",
            description: "Name of the clock to modify",
          },
          segments: {
            type: "number",
            description:
              "Number of segments to fill (positive) or unfill (negative)",
          },
        },
        required: ["clockName", "segments"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "awardXP",
      description:
        "Award experience points to characters. Use after defeating enemies, completing quests, or achieving milestones.",
      parameters: {
        type: "object",
        properties: {
          awards: {
            type: "array",
            items: {
              type: "object",
              properties: {
                characterName: {
                  type: "string",
                  description: "Name of the character receiving XP",
                },
                amount: {
                  type: "number",
                  description: "Amount of XP to award",
                },
              },
              required: ["characterName", "amount"],
            },
            description: "List of XP awards for each character",
          },
          reason: {
            type: "string",
            description:
              "Reason for the XP award (e.g., 'Defeated the goblin patrol', 'Completed the rescue quest')",
          },
        },
        required: ["awards", "reason"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "spawnEnemy",
      description:
        "Create an enemy combatant. Use when combat begins or new enemies appear. CR determines XP reward.",
      parameters: {
        type: "object",
        properties: {
          name: {
            type: "string",
            description:
              "Name of the enemy (e.g., 'Goblin 1', 'Figura Encapuchada')",
          },
          hp: {
            type: "number",
            description: "Maximum and current HP",
          },
          ac: {
            type: "number",
            description: "Armor Class",
          },
          attackBonus: {
            type: "number",
            description: "Attack bonus (e.g., +4)",
          },
          damage: {
            type: "string",
            description: "Damage formula (e.g., '1d6+2')",
          },
          damageType: {
            type: "string",
            description: "Type of damage (e.g., 'slashing', 'fire')",
          },
          cr: {
            type: "number",
            description:
              "Challenge Rating (e.g., 0.25 for CR 1/4, 0.5 for CR 1/2, 1, 2, etc.)",
          },
        },
        required: [
          "name",
          "hp",
          "ac",
          "attackBonus",
          "damage",
          "damageType",
          "cr",
        ],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "enemyAttack",
      description:
        "Make an enemy attack a player character. Rolls attack and damage automatically.",
      parameters: {
        type: "object",
        properties: {
          enemyName: {
            type: "string",
            description: "Name of the attacking enemy",
          },
          targetName: {
            type: "string",
            description: "Name of the target PC",
          },
        },
        required: ["enemyName", "targetName"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "recordMoralAction",
      description:
        "Record a morally significant action by a player character. Use when a PC does something that goes against or reinforces their alignment. Can award or penalize XP.",
      parameters: {
        type: "object",
        properties: {
          characterName: {
            type: "string",
            description: "Name of the character who performed the action",
          },
          description: {
            type: "string",
            description:
              "Description of the action (e.g., 'Killed an innocent merchant for no reason')",
          },
          actionType: {
            type: "string",
            enum: ["good", "evil", "lawful", "chaotic"],
            description: "The moral nature of the action",
          },
          severity: {
            type: "string",
            enum: ["minor", "moderate", "major"],
            description: "How significant the action is",
          },
          xpModifier: {
            type: "number",
            description:
              "XP to add (positive) or remove (negative). Use negative for evil acts by good characters.",
          },
        },
        required: ["characterName", "description", "actionType", "severity"],
      },
    },
  },
];

export type ToolName =
  | "rulesLookup"
  | "rollDice"
  | "resolveAbilityCheck"
  | "resolveSavingThrow"
  | "resolveAttack"
  | "applyDamage"
  | "applyHealing"
  | "applyCondition"
  | "removeCondition"
  | "updateScene"
  | "advanceClock"
  | "awardXP"
  | "spawnEnemy"
  | "enemyAttack"
  | "recordMoralAction";
