import type { MediaKind, ModelId } from "./model";

export const jobStatuses = [
  "queued",
  "running",
  "succeeded",
  "failed",
  "canceled",
] as const;

export type JobStatus = (typeof jobStatuses)[number];

const transitions: Record<JobStatus, readonly JobStatus[]> = {
  queued: ["running", "failed", "canceled"],
  running: ["succeeded", "failed", "canceled"],
  succeeded: [],
  failed: [],
  canceled: [],
};

export function canTransition(from: JobStatus, to: JobStatus): boolean {
  return transitions[from].includes(to);
}

export function isTerminalStatus(status: JobStatus): boolean {
  return transitions[status].length === 0;
}

export interface JobError {
  code: string;
  message?: string;
  retryable?: boolean;
}

export interface MediaResult {
  /** Index of this result inside a multi-image generation. */
  index: number;
  kind: MediaKind;
  mimeType: string;
  /** Storage key relative to the media store, never a provider URL. */
  storageKey?: string;
  sourceUrl?: string;
  bytes?: number;
  width?: number;
  height?: number;
  durationSeconds?: number;
}

export interface MediaUsage {
  images?: number;
  inputVideoSeconds?: number;
  outputVideoSeconds?: number;
  resolution?: string;
  raw?: Record<string, unknown>;
}

export interface MediaCost {
  amount: number;
  currency: string;
  estimated: boolean;
  unit?: string;
  unitPrice?: number;
  priceVersion?: string;
  source?: string;
}

export interface MediaJob {
  id: string;
  ownerId?: string;
  kind: MediaKind;
  modelId: ModelId;
  providerId: string;
  prompt: string;
  params: Record<string, unknown>;
  status: JobStatus;
  providerJobId?: string;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  finishedAt?: string;
  error?: JobError;
  usage?: MediaUsage;
  cost?: MediaCost;
  results?: MediaResult[];
}

export interface JobTransition {
  from: JobStatus;
  to: JobStatus;
}
