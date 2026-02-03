export interface Adventure {
  id: string;
  campaignId: string;
  title: string;
  description?: string;
  bibleMarkdown: string;
  levelRange: {
    min: number;
    max: number;
  };
  tags: string[];
  isIngested: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdventureCreateInput {
  title: string;
  description?: string;
  bibleMarkdown: string;
  levelRange?: {
    min: number;
    max: number;
  };
  tags?: string[];
}

export interface AdventureUpdateInput {
  title?: string;
  description?: string;
  bibleMarkdown?: string;
  levelRange?: {
    min: number;
    max: number;
  };
  tags?: string[];
  isIngested?: boolean;
}
