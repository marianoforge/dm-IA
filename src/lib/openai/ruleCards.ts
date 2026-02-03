import { getOpenAIClient } from "./client";
import { RuleCardCreateInput } from "@/types/rules";

const MODEL = "gpt-4o-mini";

export async function generateRuleCard(
  title: string,
  rawExcerpt: string,
  book: string
): Promise<RuleCardCreateInput> {
  const client = getOpenAIClient();

  const response = await client.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `Eres un experto en D&D 5e 2024. Tu tarea es convertir excerpts de reglas en "Rule Cards" estructuradas.

Una Rule Card debe contener:
1. summary: Un resumen conciso de la regla (2-3 oraciones)
2. steps: Lista de pasos para aplicar la regla (si aplica)
3. edgeCases: Casos especiales o excepciones importantes
4. examples: 1-2 ejemplos prácticos de uso
5. tags: Keywords relevantes para búsqueda

IMPORTANTE:
- NO copies texto verbatim del excerpt
- Resume y parafrasea en tus propias palabras
- Enfócate en la mecánica práctica
- Sé conciso pero completo

Responde en JSON:
{
  "summary": "...",
  "steps": ["paso1", "paso2"],
  "edgeCases": ["caso1"],
  "examples": ["ejemplo1"],
  "tags": ["tag1", "tag2"]
}`,
      },
      {
        role: "user",
        content: `Convierte este excerpt de ${book} sobre "${title}" en una Rule Card:\n\n${rawExcerpt}`,
      },
    ],
    response_format: { type: "json_object" },
    temperature: 0.3,
    max_tokens: 800,
  });

  const content = response.choices[0]?.message?.content || "{}";

  try {
    const parsed = JSON.parse(content);
    return {
      title,
      summary: parsed.summary || "",
      steps: parsed.steps || [],
      edgeCases: parsed.edgeCases || [],
      examples: parsed.examples || [],
      tags: parsed.tags || [],
      sourceRef: `${book}: ${title}`,
    };
  } catch {
    return {
      title,
      summary: "Error parsing rule card",
      steps: [],
      edgeCases: [],
      examples: [],
      tags: [],
      sourceRef: `${book}: ${title}`,
    };
  }
}
