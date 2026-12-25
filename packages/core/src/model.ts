export const mediaKinds = ["image", "video"] as const;

export type MediaKind = (typeof mediaKinds)[number];

export type MediaOperation =
  | "image.text-to-image"
  | "image.image-to-image"
  | "image.edit"
  | "video.text-to-video"
  | "video.image-to-video"
  | "video.reference-to-video"
  | "video.edit";

/**
 * Model ids follow Magpie's `{provider}/{model}` convention. The provider is
 * part of the id, so the same upstream model can be exposed by a direct
 * provider and by a gateway under two different ids.
 */
export type ModelId = `${string}/${string}`;

export interface ModelParameterOption {
  value: string;
  label: string;
}

export interface ModelParameter {
  name: string;
  label: string;
  type: "string" | "number" | "boolean" | "enum";
  required?: boolean;
  default?: string | number | boolean;
  options?: readonly ModelParameterOption[];
  min?: number;
  max?: number;
  description?: string;
}

export interface ModelInputs {
  images?: {
    required?: boolean;
    min?: number;
    max: number;
  };
  videos?: {
    required?: boolean;
    min?: number;
    max: number;
    maxTotalSeconds?: number;
  };
  audios?: {
    required?: boolean;
    max: number;
  };
}

export interface ModelDescriptor {
  id: ModelId;
  provider: string;
  model: string;
  displayName: string;
  kind: MediaKind;
  operations: readonly MediaOperation[];
  parameters: readonly ModelParameter[];
  inputs?: ModelInputs;
  description?: string;
}

export function makeModelId(provider: string, model: string): ModelId {
  if (provider.trim() === "" || provider.includes("/")) {
    throw new Error(`Invalid provider name: ${provider}`);
  }
  if (model.trim() === "" || model.includes("/")) {
    throw new Error(`Invalid model name: ${model}`);
  }
  return `${provider}/${model}`;
}

export function parseModelId(id: string): { provider: string; model: string } {
  const separator = id.indexOf("/");
  if (separator <= 0 || separator === id.length - 1) {
    throw new Error(`Invalid model id: ${id}`);
  }
  const provider = id.slice(0, separator);
  const model = id.slice(separator + 1);
  if (provider.includes("/") || model.includes("/")) {
    throw new Error(`Invalid model id: ${id}`);
  }
  return { provider, model };
}
