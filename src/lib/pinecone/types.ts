export interface VectorMetadata {
  content: string;
  section: string;
  title: string;
  tags: string[];
  source: string;
  chunkIndex?: number;
}

export interface SearchResult {
  id: string;
  score: number;
  content: string;
  section: string;
  title: string;
  tags: string[];
  source: string;
}

export interface UpsertRecord {
  id: string;
  values: number[];
  metadata: VectorMetadata;
}

export const NAMESPACES = {
  RULES_PUBLIC: "rules_public",
  STORY_CAMPAIGN: "story_campaign",
  RULE_CARDS: "rule_cards",
} as const;

export type Namespace = (typeof NAMESPACES)[keyof typeof NAMESPACES];
