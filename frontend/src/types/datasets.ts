import type { Campaign } from "./metrics";

export type Dataset = {
  id: string;
  name: string;
  row_count: number;
  note_count: number;
  campaigns: Campaign[];
};

export type ImportIssue = { file: string; row?: number; message: string };
