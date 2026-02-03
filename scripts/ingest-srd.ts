import * as fs from "fs";
import * as path from "path";
import { config } from "dotenv";

config({ path: ".env.local" });

import { Pinecone } from "@pinecone-database/pinecone";
import OpenAI from "openai";

interface Chunk {
  id: string;
  content: string;
  section: string;
  title: string;
  tags: string[];
  chunkIndex: number;
}

const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIMENSIONS = 1536;
const NAMESPACE = "rules_public";
const BATCH_SIZE = 50;

async function main() {
  console.log("🎲 SRD 5.2 Ingestion Script\n");

  const pineconeApiKey = process.env.PINECONE_API_KEY;
  const pineconeIndex = process.env.PINECONE_INDEX;
  const openaiApiKey = process.env.OPENAI_API_KEY;

  if (!pineconeApiKey || !pineconeIndex || !openaiApiKey) {
    console.error("❌ Missing environment variables:");
    if (!pineconeApiKey) console.error("   - PINECONE_API_KEY");
    if (!pineconeIndex) console.error("   - PINECONE_INDEX");
    if (!openaiApiKey) console.error("   - OPENAI_API_KEY");
    process.exit(1);
  }

  const pinecone = new Pinecone({ apiKey: pineconeApiKey });
  const openai = new OpenAI({ apiKey: openaiApiKey });
  const index = pinecone.index(pineconeIndex);

  const srdDir = path.join(process.cwd(), "data", "srd");

  if (!fs.existsSync(srdDir)) {
    console.log("📁 Creating data/srd directory...");
    fs.mkdirSync(srdDir, { recursive: true });
    console.log("\n⚠️  No SRD files found in data/srd/");
    console.log("   Please add markdown files with SRD content.");
    console.log(
      "   You can download the SRD 5.2 from: https://www.dndbeyond.com/resources/1781-systems-reference-document-srd"
    );
    console.log("\n   Example structure:");
    console.log("   data/srd/");
    console.log("   ├── combat.md");
    console.log("   ├── spellcasting.md");
    console.log("   ├── conditions.md");
    console.log("   └── ...");
    process.exit(0);
  }

  const files = fs.readdirSync(srdDir).filter((f) => f.endsWith(".md"));

  if (files.length === 0) {
    console.log("⚠️  No markdown files found in data/srd/");
    process.exit(0);
  }

  console.log(`📚 Found ${files.length} SRD files\n`);

  const allChunks: Chunk[] = [];

  for (const file of files) {
    const filePath = path.join(srdDir, file);
    const content = fs.readFileSync(filePath, "utf-8");
    const chunks = chunkMarkdown(content, file.replace(".md", ""));
    allChunks.push(...chunks);
    console.log(`   📄 ${file}: ${chunks.length} chunks`);
  }

  console.log(`\n📊 Total chunks: ${allChunks.length}`);
  console.log(`🧠 Generating embeddings...\n`);

  const records: {
    id: string;
    values: number[];
    metadata: Record<string, unknown>;
  }[] = [];

  for (let i = 0; i < allChunks.length; i += BATCH_SIZE) {
    const batch = allChunks.slice(i, i + BATCH_SIZE);
    const texts = batch.map((c) => c.content);

    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: texts,
      dimensions: EMBEDDING_DIMENSIONS,
    });

    for (let j = 0; j < batch.length; j++) {
      records.push({
        id: batch[j].id,
        values: response.data[j].embedding,
        metadata: {
          content: batch[j].content,
          section: batch[j].section,
          title: batch[j].title,
          tags: batch[j].tags,
          source: "srd-5.2",
          chunkIndex: batch[j].chunkIndex,
        },
      });
    }

    const progress = Math.min(i + BATCH_SIZE, allChunks.length);
    console.log(`   ✓ Embedded ${progress}/${allChunks.length} chunks`);
  }

  console.log(`\n📤 Uploading to Pinecone (namespace: ${NAMESPACE})...\n`);

  for (let i = 0; i < records.length; i += 100) {
    const batch = records.slice(i, i + 100);
    await index.namespace(NAMESPACE).upsert({
      records: batch.map((r) => ({
        id: r.id,
        values: r.values,
        metadata: r.metadata as unknown as Record<
          string,
          string | number | boolean | string[]
        >,
      })),
    });
    console.log(
      `   ✓ Uploaded ${Math.min(i + 100, records.length)}/${
        records.length
      } vectors`
    );
  }

  console.log("\n✅ Ingestion complete!");
  console.log(`   📊 ${records.length} vectors in namespace '${NAMESPACE}'`);
}

function chunkMarkdown(markdown: string, filename: string): Chunk[] {
  const chunks: Chunk[] = [];
  const sections = splitBySections(markdown);

  for (const section of sections) {
    const sectionChunks = splitIntoChunks(section.content, 1000, 100);

    for (let i = 0; i < sectionChunks.length; i++) {
      const id = `srd-${filename}-${sanitizeId(section.title)}-${i}`;

      chunks.push({
        id,
        content: `${section.title}\n\n${sectionChunks[i]}`,
        section: section.section || filename,
        title: section.title,
        tags: extractTags(section.title, sectionChunks[i]),
        chunkIndex: i,
      });
    }
  }

  return chunks;
}

function splitBySections(
  markdown: string
): { section: string; title: string; content: string }[] {
  const sections: { section: string; title: string; content: string }[] = [];
  const lines = markdown.split("\n");

  let currentSection = "";
  let currentTitle = "";
  let currentContent: string[] = [];

  for (const line of lines) {
    const h1Match = line.match(/^#\s+(.+)$/);
    const h2Match = line.match(/^##\s+(.+)$/);
    const h3Match = line.match(/^###\s+(.+)$/);

    if (h1Match || h2Match || h3Match) {
      if (currentContent.length > 0 && currentTitle) {
        sections.push({
          section: currentSection,
          title: currentTitle,
          content: currentContent.join("\n").trim(),
        });
      }

      if (h1Match) currentSection = h1Match[1];
      currentTitle = h3Match?.[1] || h2Match?.[1] || h1Match?.[1] || "";
      currentContent = [];
    } else {
      currentContent.push(line);
    }
  }

  if (currentContent.length > 0 && currentTitle) {
    sections.push({
      section: currentSection,
      title: currentTitle,
      content: currentContent.join("\n").trim(),
    });
  }

  return sections.filter((s) => s.content.length > 30);
}

function splitIntoChunks(
  text: string,
  maxSize: number,
  overlap: number
): string[] {
  if (text.length <= maxSize) return [text];

  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = start + maxSize;

    if (end < text.length) {
      const lastPeriod = text.lastIndexOf(".", end);
      const lastNewline = text.lastIndexOf("\n", end);
      const breakPoint = Math.max(lastPeriod, lastNewline);

      if (breakPoint > start + maxSize / 2) {
        end = breakPoint + 1;
      }
    }

    chunks.push(text.slice(start, end).trim());
    start = end - overlap;
  }

  return chunks;
}

function sanitizeId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

function extractTags(title: string, content: string): string[] {
  const tags: string[] = [];
  const combined = `${title} ${content}`.toLowerCase();

  const keywords = [
    "combat",
    "attack",
    "damage",
    "spell",
    "spellcasting",
    "saving throw",
    "ability check",
    "skill",
    "condition",
    "equipment",
    "weapon",
    "armor",
    "movement",
    "action",
    "bonus action",
    "reaction",
    "rest",
    "death",
    "healing",
    "hit points",
    "advantage",
    "disadvantage",
    "proficiency",
  ];

  for (const kw of keywords) {
    if (combined.includes(kw)) {
      tags.push(kw.replace(/\s+/g, "-"));
    }
  }

  return [...new Set(tags)];
}

main().catch(console.error);
