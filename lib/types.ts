import type { Block } from "./chain";

export type Candidate = { id: string; name: string; tagline: string; hue: number };

export type Election = {
  id: string;
  title: string;
  description: string;
  candidates: Candidate[];
  status: "draft" | "live" | "ended";
  startedAt?: number;
  endedAt?: number;
};

export type Voter = {
  id: string;
  name: string;
  studentId: string;
  status: "pending" | "verified" | "rejected";
  registeredAt: number;
};

export type State = {
  version: number;
  election: Election;
  voters: Voter[];
  chain: Block[];
  /** demo only: set when someone edits a stored block to show tamper detection */
  tampered?: number | null;
};
