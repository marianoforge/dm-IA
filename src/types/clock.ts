export type ClockType = "progress" | "countdown" | "danger";

export interface Clock {
  id: string;
  name: string;
  type: ClockType;
  segments: number;
  filled: number;
  description?: string;
}
