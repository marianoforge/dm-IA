# DM System (D&D 2024+ Updated) — Personal Premium DM

## Goal

Build a premium AI Dungeon Master app accessible from anywhere. Must:

- Run campaigns/sessions, narrate story, manage combat, and apply rules reliably.
- Use SRD 5.2 as public rules base (RAG in Pinecone).
- Support D&D Beyond (PHB/DMG) via user-provided excerpts -> convert to "Rule Cards" (summaries) to avoid storing long copyrighted text.
- Prevent hallucinations: deterministic rules engine + tool calling.
- Persist continuity: Firestore gameState + logs + recaps + clocks.

## Stack

- Next.js (pages router), TypeScript, Tailwind
- Firebase Auth + Firestore + Firebase Storage
- Pinecone for vector search (SRD + story + rule cards)
- OpenAI Responses API for tool-calling (DM brain)

## Non-goals

- No scraping of D&D Beyond.
- No storing full PHB/DMG text in Pinecone.
- No long verbatim outputs from copyrighted books.

## Data model (Firestore)

campaigns/{campaignId}

- members/{uid}: { role: "dm"|"player" }
- sessions/{sessionId}: { status, gameState, summaryShort, summaryLong, lastMessages[] }
- characters/{charId}: { name, stats, hp, ac, skills, spells, resources, source: "ddb"|"manual" }
- adventures/{adventureId}: { title, bibleMarkdown, tags, levelRange }
- rule_excerpts/{excerptId}: { title, book, ddbUrl, rawExcerpt, createdAt, tags } // PRIVATE
- rule_cards/{cardId}: { title, ruleId, summary, steps[], edgeCases[], examples[], tags, sourceRef } // Indexable
- house_rules/{ruleId}: { title, ruling, reason, createdAt }
- events/{eventId}: { ts, type, payload }

gameState JSON fields:

- scene: { locationId, timeOfDay, threatLevel }
- party: PC[] (hp, ac, conditions, resources)
- npcs: NPC[] (card refs)
- combat?: { round, turnIndex, initiativeOrder[], effects[] }
- clocks: Clock[]
- cluesFound: string[]
- quests: Quest[]
- inventoryRefs: string[]

## Pinecone namespaces

- rules_public_updated: SRD 5.2 chunks + optionally Basic Rules updated
- story_campaign: adventure bible + npc/location cards + session recaps
- rule_cards: summarized rule cards derived from DDB excerpts (NOT raw excerpts)

## Core API routes

POST /api/dm/turn
POST /api/rules/search
POST /api/rules/excerpt (store excerpt private + generate rule card + index card)
POST /api/combat/action
POST /api/campaigns/... CRUD minimal

## Tools (function calling)

- rulesLookup(query, namespace): returns top passages + metadata
- rollDice(formula, mode)
- resolveCheck(pcId, skill, dc, mode)
- resolveAttack(attackerId, targetId, params)
- applyDamage(targetId, amount, type)
- applyCondition(targetId, condition, duration)
- advanceTurn()
- saveSessionState(gameState, events, summaryDelta)

## DM Prompt policies

- If an action affects hp/resources/conditions/death/combat => MUST call rulesLookup + deterministic tool.
- If rules are unclear => ask for DDB excerpt OR create a house rule and persist it.
- Never output long verbatim copyrighted text.
- Always produce 2-4 actionable options for players.
- Keep continuity: reference last recap and clocks.

## UI

Session page:

- chat
- right panel: initiative/hp/conditions/clocks
- "Add DDB Rule Excerpt" modal
- "Recap" button
- "Start combat" / "End combat"

## Implementation order

Phase 1: Firestore + Auth + session chat + DM turn endpoint (stub)
Phase 2: rules engine tools + combat UI minimal
Phase 3: Pinecone SRD 5.2 ingestion + rules search
Phase 4: adventure bible upload + story retrieval + clocks + recap
Phase 5: DDB excerpt -> rule card pipeline + indexing
