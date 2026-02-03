export interface RuleExcerpt {
  id: string;
  campaignId: string;
  title: string;
  book: "PHB" | "DMG" | "MM" | "XGE" | "TCE" | "other";
  ddbUrl?: string;
  rawExcerpt: string;
  tags: string[];
  createdAt: Date;
}

export interface RuleCard {
  id: string;
  campaignId: string;
  excerptId: string;
  title: string;
  summary: string;
  steps: string[];
  edgeCases: string[];
  examples: string[];
  tags: string[];
  sourceRef: string;
  isIngested: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface RuleCardCreateInput {
  title: string;
  summary: string;
  steps: string[];
  edgeCases: string[];
  examples: string[];
  tags: string[];
  sourceRef: string;
}

export interface HouseRule {
  id: string;
  campaignId: string;
  title: string;
  ruling: string;
  reason: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface HouseRuleCreateInput {
  title: string;
  ruling: string;
  reason?: string;
  tags?: string[];
}

export type BookType = RuleExcerpt["book"];
