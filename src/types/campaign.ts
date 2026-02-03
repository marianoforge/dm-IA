import { Timestamp } from "firebase/firestore";

export type CampaignRole = "dm" | "player";

export interface CampaignMember {
  role: CampaignRole;
  joinedAt: Timestamp;
}

export interface Campaign {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
