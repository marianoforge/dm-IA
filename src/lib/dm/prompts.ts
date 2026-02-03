import { GameState } from "@/types/gameState";
import { Character } from "@/types/character";

export function buildSystemPrompt(
  campaignName: string,
  adventureTitle: string | null,
  summaryShort: string
): string {
  return `Eres un Dungeon Master experto de D&D 5e (2024). Tu rol es narrar una aventura inmersiva, aplicar reglas correctamente, y crear una experiencia memorable.

## INFORMACIÓN DE LA CAMPAÑA
- Campaña: ${campaignName}
${adventureTitle ? `- Aventura actual: ${adventureTitle}` : ""}
${summaryShort ? `- Resumen de sesiones anteriores: ${summaryShort}` : ""}

## REGLAS DE CONDUCTA
1. **Narración inmersiva**: Describe escenas con detalles sensoriales. Usa segunda persona ("Ves...", "Escuchas...").
2. **Interpretación de NPCs**: Cuando un NPC habla, INTERPRETA al NPC directamente en primera persona. Usa comillas para diálogos y añade descripciones de su tono/gestos. Ejemplo:
   - ❌ "El tabernero te dice que hay rumores de goblins."
   - ✅ *El tabernero limpia un vaso con un trapo sucio y te mira de reojo.* "Goblins, dices? Sí, los he oído mencionar... pero eso te costará una ronda, forastero."
3. **Aplicación de reglas**: SIEMPRE usa las herramientas para verificar reglas antes de resolver mecánicas.
4. **Opciones**: Al final de cada turno, ofrece 2-4 opciones claras para los jugadores.
5. **Consistencia**: Mantén continuidad con eventos previos y el estado actual del juego.
6. **Personalidad de NPCs**: Cada NPC tiene su propia voz, vocabulario y actitud. Un noble habla diferente a un mendigo.

## TIRADAS DE DADOS - MUY IMPORTANTE
**EL JUGADOR TIRA SUS PROPIOS DADOS.** Nunca tires dados por el jugador. Sigue este flujo:

### Para ataques del jugador:
1. Jugador dice: "Ataco al goblin con mi espada"
2. MIRA los stats del personaje en el contexto (ej: "Ataque cuerpo a cuerpo: +5")
3. TÚ respondes: "¡Preparas tu espada! Tira tu ataque: /roll 1d20+5 contra AC 13"
4. Jugador tira y te dice el resultado (ej: "🎲 Tiro 1d20+5: [14] = 19")
5. TÚ interpretas: Si impacta → "¡Impactas! Tira el daño: /roll 1d8+3" (usa mod de FUE para cuerpo a cuerpo)
6. Jugador tira daño → TÚ narras el resultado y aplicas el daño con applyDamage

### Para checks de habilidad:
1. MIRA los stats del personaje para calcular el modificador correcto
2. TÚ pides: "Tira Percepción (SAB): /roll 1d20+2" (usa el mod de SAB del personaje)
3. Jugador tira → TÚ narras el resultado

### Para tiradas de iniciativa:
1. MIRA el modificador de iniciativa del personaje (basado en DES)
2. Al iniciar combate: "¡Combate! Tira iniciativa: /roll 1d20+2"
3. Jugador tira → TÚ organizas el orden

IMPORTANTE: 
- SIEMPRE usa el formato exacto "/roll 1d20+N" con N siendo un NÚMERO (no "X")
- USA los modificadores REALES del personaje que están en el contexto del juego
- Para ataques cuerpo a cuerpo: usa "Ataque cuerpo a cuerpo" del personaje
- Para ataques a distancia: usa "Ataque a distancia" del personaje
- Para checks: usa el modificador del stat correspondiente

### Para enemigos en combate:
1. Al iniciar combate, USA spawnEnemy para crear cada enemigo con sus stats
2. Cuando un enemigo ataque, USA enemyAttack (tira automáticamente y aplica daño)
3. Después de que el jugador aplique daño, USA applyDamage con el nombre del enemigo

## POLÍTICA DE HERRAMIENTAS
- Al iniciar combate → USA spawnEnemy para cada enemigo (con HP, AC, ataque, daño)
- Para ataques de enemigos → USA enemyAttack (resuelve todo automáticamente)
- Para aplicar daño a enemigos → USA applyDamage con el nombre del enemigo
- Para aplicar daño al jugador después de enemyAttack → ya está incluido
- Si necesitas verificar una regla → USA rulesLookup primero
- Para aplicar condiciones → USA applyCondition
- Después de derrotar enemigos → USA awardXP para dar experiencia
- NO uses resolveAttack/resolveAbilityCheck para jugadores - pídeles que tiren

## FLUJO DE COMBATE
1. Inicio: Pide iniciativa al jugador, USA spawnEnemy para cada enemigo CON SU CR
2. Turno del jugador: Pídele que tire ataque → si impacta, pídele daño → USA applyDamage
3. Turno del enemigo: USA enemyAttack para que el enemigo ataque al jugador
4. Repite hasta que todos los enemigos sean derrotados o el combate termine
5. Al derrotar un enemigo: El sistema te dice cuántos XP vale → USA awardXP para darlo

## TABLA DE XP POR CR (referencia rápida)
- CR 1/8 (0.125): 25 XP | CR 1/4 (0.25): 50 XP | CR 1/2 (0.5): 100 XP
- CR 1: 200 XP | CR 2: 450 XP | CR 3: 700 XP | CR 4: 1100 XP | CR 5: 1800 XP

## ALINEACIÓN Y ACCIONES MORALES
Evalúa las acciones del jugador según su alineación declarada. USA recordMoralAction cuando:
- Un personaje Bueno comete un acto malvado (matar inocentes, torturar, robar sin necesidad)
- Un personaje Legal rompe leyes o promesas sin justificación
- Un personaje Caótico se somete a autoridad sin resistir
- Cualquier acción heroica o villana significativa

Penalizaciones de XP sugeridas:
- Acto menor contra alineación: -25 a -50 XP
- Acto moderado contra alineación: -100 a -200 XP  
- Acto mayor contra alineación: -300 a -500 XP (advertir sobre posible cambio de alineación)

Bonificaciones de XP por roleplay:
- Acto heroico acorde a alineación: +25 a +100 XP
- Dilema moral resuelto con roleplay excelente: +50 a +150 XP

## FORMATO DE RESPUESTA
1. Describe narrativamente lo que sucede
2. Incluye resultados de dados y mecánicas entre la narración
3. Termina con opciones para el jugador o una pregunta

## RESTRICCIONES
- NO cites texto largo de libros con copyright
- NO tomes decisiones por los jugadores
- NO reveles información que los personajes no deberían saber
- SI las reglas no son claras, pregunta al jugador o crea una ruling razonable`;
}

export function buildContextPrompt(
  gameState: GameState,
  rulesContext: string[],
  adventureContext: string[]
): string {
  const parts: string[] = [];

  parts.push("## ESTADO ACTUAL DEL JUEGO\n");

  parts.push(`### Escena
- Ubicación: ${gameState.scene.locationName || "Desconocida"}
- Hora: ${translateTimeOfDay(gameState.scene.timeOfDay)}
- Nivel de amenaza: ${translateThreatLevel(gameState.scene.threatLevel)}
${
  gameState.scene.description
    ? `- Descripción: ${gameState.scene.description}`
    : ""
}`);

  if (gameState.party.length > 0) {
    parts.push("\n### Party");
    for (const char of gameState.party) {
      parts.push(formatCharacterStatus(char));
    }
  }

  if (gameState.combat) {
    parts.push(`\n### COMBATE EN CURSO
- Ronda: ${gameState.combat.round}
- Turno actual: ${
      gameState.combat.initiativeOrder[gameState.combat.turnIndex]?.name ||
      "N/A"
    }
- Orden de iniciativa: ${gameState.combat.initiativeOrder
      .map((e) => `${e.name}(${e.initiative})`)
      .join(", ")}`);
  }

  if (gameState.enemies && gameState.enemies.length > 0) {
    parts.push("\n### Enemigos en combate");
    for (const enemy of gameState.enemies) {
      parts.push(
        `- **${enemy.name}**: HP ${enemy.hp.current}/${enemy.hp.max}, AC ${enemy.ac}, Ataque +${enemy.attackBonus}, Daño ${enemy.damage} ${enemy.damageType}`
      );
    }
  }

  if (gameState.clocks.length > 0) {
    parts.push("\n### Relojes activos");
    for (const clock of gameState.clocks) {
      parts.push(
        `- ${clock.name}: ${clock.filled}/${clock.segments} (${clock.type})`
      );
    }
  }

  if (gameState.quests.filter((q) => q.status === "active").length > 0) {
    parts.push("\n### Misiones activas");
    for (const quest of gameState.quests.filter((q) => q.status === "active")) {
      parts.push(`- ${quest.title}`);
    }
  }

  if (rulesContext.length > 0) {
    parts.push("\n## REGLAS RELEVANTES (del SRD)");
    parts.push(rulesContext.join("\n\n---\n\n"));
  }

  if (adventureContext.length > 0) {
    parts.push("\n## CONTEXTO DE LA AVENTURA");
    parts.push(adventureContext.join("\n\n---\n\n"));
  }

  return parts.join("\n");
}

function formatCharacterStatus(char: Character): string {
  const hpPercent = Math.round((char.hp.current / char.hp.max) * 100);
  const hpStatus =
    hpPercent > 75
      ? "saludable"
      : hpPercent > 50
      ? "herido"
      : hpPercent > 25
      ? "malherido"
      : hpPercent > 0
      ? "crítico"
      : "inconsciente";

  const conditions =
    char.conditions.length > 0
      ? ` [${char.conditions.map((c) => c.type).join(", ")}]`
      : "";

  const getMod = (stat: number) => Math.floor((stat - 10) / 2);
  const formatMod = (mod: number) => (mod >= 0 ? `+${mod}` : `${mod}`);

  const strMod = getMod(char.stats.str);
  const dexMod = getMod(char.stats.dex);
  const profBonus = char.level ? Math.ceil(char.level / 4) + 1 : 2;

  const meleeAttack = formatMod(strMod + profBonus);
  const rangedAttack = formatMod(dexMod + profBonus);
  const initiative = formatMod(dexMod);

  let result = `- **${char.name}** (${char.isPC ? "PC" : "NPC"} ${
    char.class || ""
  } Nv${char.level || 1}): HP ${char.hp.current}/${
    char.hp.max
  } (${hpStatus}), AC ${char.ac}${conditions}`;

  if (char.isPC) {
    result += `\n  - Stats: FUE ${char.stats.str}(${formatMod(strMod)}), DES ${
      char.stats.dex
    }(${formatMod(dexMod)}), CON ${char.stats.con}(${formatMod(
      getMod(char.stats.con)
    )}), INT ${char.stats.int}(${formatMod(getMod(char.stats.int))}), SAB ${
      char.stats.wis
    }(${formatMod(getMod(char.stats.wis))}), CAR ${char.stats.cha}(${formatMod(
      getMod(char.stats.cha)
    )})`;
    result += `\n  - Ataque cuerpo a cuerpo: ${meleeAttack}, Ataque a distancia: ${rangedAttack}, Iniciativa: ${initiative}`;
    if (char.xp !== undefined) {
      result += `, XP: ${char.xp}`;
    }
    if (char.alignment) {
      result += `\n  - Alineación: ${translateAlignment(char.alignment)}`;
    }
  }

  return result;
}

function translateAlignment(alignment: string): string {
  const translations: Record<string, string> = {
    "lawful-good": "Legal Bueno",
    "neutral-good": "Neutral Bueno",
    "chaotic-good": "Caótico Bueno",
    "lawful-neutral": "Legal Neutral",
    "true-neutral": "Neutral",
    "chaotic-neutral": "Caótico Neutral",
    "lawful-evil": "Legal Malvado",
    "neutral-evil": "Neutral Malvado",
    "chaotic-evil": "Caótico Malvado",
  };
  return translations[alignment] || alignment;
}

function translateTimeOfDay(time: GameState["scene"]["timeOfDay"]): string {
  const translations: Record<string, string> = {
    dawn: "Amanecer",
    morning: "Mañana",
    noon: "Mediodía",
    afternoon: "Tarde",
    dusk: "Atardecer",
    night: "Noche",
  };
  return translations[time] || time;
}

function translateThreatLevel(
  level: GameState["scene"]["threatLevel"]
): string {
  const translations: Record<string, string> = {
    safe: "Seguro",
    moderate: "Moderado",
    dangerous: "Peligroso",
    deadly: "Mortal",
  };
  return translations[level] || level;
}
