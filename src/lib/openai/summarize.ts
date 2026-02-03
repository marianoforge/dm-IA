import { getOpenAIClient } from "./client";

const SUMMARIZE_MODEL = "gpt-4o-mini";

export async function generateRecap(
  messages: { role: string; content: string }[],
  sessionNumber: number
): Promise<{ short: string; long: string }> {
  const client = getOpenAIClient();

  const conversationText = messages
    .map((m) => `[${m.role}]: ${m.content}`)
    .join("\n\n");

  const response = await client.chat.completions.create({
    model: SUMMARIZE_MODEL,
    messages: [
      {
        role: "system",
        content: `Eres un asistente que resume sesiones de D&D. Genera dos resúmenes:
1. CORTO: 2-3 oraciones que capturen lo más importante (para recordar rápido).
2. LARGO: Un resumen detallado en 2-3 párrafos con eventos clave, decisiones importantes, NPCs encontrados, y consecuencias.

Responde en formato JSON:
{
  "short": "...",
  "long": "..."
}`,
      },
      {
        role: "user",
        content: `Resume la sesión ${sessionNumber} de esta campaña de D&D:\n\n${conversationText}`,
      },
    ],
    response_format: { type: "json_object" },
    temperature: 0.7,
    max_tokens: 1000,
  });

  const content = response.choices[0]?.message?.content || "{}";

  try {
    const parsed = JSON.parse(content);
    return {
      short: parsed.short || "",
      long: parsed.long || "",
    };
  } catch {
    return { short: "", long: content };
  }
}

export async function generateNPCSummary(
  name: string,
  interactions: string[]
): Promise<string> {
  const client = getOpenAIClient();

  const response = await client.chat.completions.create({
    model: SUMMARIZE_MODEL,
    messages: [
      {
        role: "system",
        content:
          "Resume la información conocida sobre este NPC basándote en las interacciones. Incluye: apariencia, personalidad, motivaciones conocidas, y relación con el grupo.",
      },
      {
        role: "user",
        content: `NPC: ${name}\n\nInteracciones:\n${interactions.join("\n\n")}`,
      },
    ],
    temperature: 0.5,
    max_tokens: 300,
  });

  return response.choices[0]?.message?.content || "";
}
