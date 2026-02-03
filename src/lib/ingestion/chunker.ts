export interface Chunk {
  id: string;
  content: string;
  section: string;
  title: string;
  tags: string[];
  chunkIndex: number;
}

export interface ChunkOptions {
  maxChunkSize?: number;
  overlapSize?: number;
  source?: string;
}

const DEFAULT_MAX_CHUNK_SIZE = 1000;
const DEFAULT_OVERLAP_SIZE = 100;

export function chunkMarkdown(
  markdown: string,
  options: ChunkOptions = {}
): Chunk[] {
  const {
    maxChunkSize = DEFAULT_MAX_CHUNK_SIZE,
    overlapSize = DEFAULT_OVERLAP_SIZE,
    source = "srd",
  } = options;

  const chunks: Chunk[] = [];
  const sections = splitBySections(markdown);

  for (const section of sections) {
    const sectionChunks = chunkSection(section, maxChunkSize, overlapSize);

    for (let i = 0; i < sectionChunks.length; i++) {
      const chunkContent = sectionChunks[i];
      const id = `${source}-${sanitizeId(section.title)}-${i}`;

      chunks.push({
        id,
        content: chunkContent,
        section: section.section,
        title: section.title,
        tags: extractTags(section.title, chunkContent),
        chunkIndex: i,
      });
    }
  }

  return chunks;
}

interface Section {
  section: string;
  title: string;
  content: string;
}

function splitBySections(markdown: string): Section[] {
  const sections: Section[] = [];
  const lines = markdown.split("\n");

  let currentSection = "";
  let currentTitle = "";
  let currentContent: string[] = [];

  for (const line of lines) {
    const h1Match = line.match(/^#\s+(.+)$/);
    const h2Match = line.match(/^##\s+(.+)$/);
    const h3Match = line.match(/^###\s+(.+)$/);

    if (h1Match || h2Match) {
      if (currentContent.length > 0 && currentTitle) {
        sections.push({
          section: currentSection,
          title: currentTitle,
          content: currentContent.join("\n").trim(),
        });
      }

      currentSection = h1Match ? h1Match[1] : currentSection;
      currentTitle = h2Match ? h2Match[1] : h1Match![1];
      currentContent = [];
    } else if (h3Match) {
      if (currentContent.length > 0 && currentTitle) {
        sections.push({
          section: currentSection,
          title: currentTitle,
          content: currentContent.join("\n").trim(),
        });
      }
      currentTitle = h3Match[1];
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

  return sections.filter((s) => s.content.length > 50);
}

function chunkSection(
  section: Section,
  maxSize: number,
  overlap: number
): string[] {
  const content = `${section.title}\n\n${section.content}`;

  if (content.length <= maxSize) {
    return [content];
  }

  const chunks: string[] = [];
  const paragraphs = content.split(/\n\n+/);
  let currentChunk = "";

  for (const paragraph of paragraphs) {
    if (currentChunk.length + paragraph.length + 2 <= maxSize) {
      currentChunk += (currentChunk ? "\n\n" : "") + paragraph;
    } else {
      if (currentChunk) {
        chunks.push(currentChunk);
        const words = currentChunk.split(" ");
        const overlapWords = words.slice(-Math.ceil(overlap / 5));
        currentChunk = overlapWords.join(" ") + "\n\n" + paragraph;
      } else {
        currentChunk = paragraph;
      }

      while (currentChunk.length > maxSize) {
        chunks.push(currentChunk.slice(0, maxSize));
        currentChunk = currentChunk.slice(maxSize - overlap);
      }
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk);
  }

  return chunks;
}

function sanitizeId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
}

function extractTags(title: string, content: string): string[] {
  const tags: string[] = [];
  const combined = `${title} ${content}`.toLowerCase();

  const ruleTypes = [
    "combat",
    "spell",
    "spellcasting",
    "ability",
    "skill",
    "condition",
    "equipment",
    "weapon",
    "armor",
    "magic item",
    "monster",
    "race",
    "class",
    "feat",
    "background",
    "movement",
    "action",
    "bonus action",
    "reaction",
    "saving throw",
    "attack",
    "damage",
    "healing",
    "death",
    "rest",
    "level",
    "experience",
  ];

  for (const type of ruleTypes) {
    if (combined.includes(type)) {
      tags.push(type.replace(" ", "-"));
    }
  }

  return [...new Set(tags)];
}
