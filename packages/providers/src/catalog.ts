import { makeModelId } from "@legopie/core"

import type { ModelDescriptor, ModelParameter } from "@legopie/core"

const imageParameters: ModelParameter[] = [
  {
    name: "size",
    label: "Size",
    type: "string",
    description: "Output size as WIDTHxHEIGHT, for example 1024x1024.",
  },
  {
    name: "n",
    label: "Images",
    type: "number",
    min: 1,
    max: 6,
    default: 1,
  },
  {
    name: "seed",
    label: "Seed",
    type: "number",
    min: 0,
    max: 2147483647,
  },
  {
    name: "negative_prompt",
    label: "Negative prompt",
    type: "string",
  },
  {
    name: "prompt_extend",
    label: "Prompt extension",
    type: "boolean",
    default: true,
  },
  {
    name: "enable_thinking",
    label: "Thinking",
    type: "boolean",
    default: true,
  },
  {
    name: "watermark",
    label: "Watermark",
    type: "boolean",
    default: false,
  },
]

const videoParameters: ModelParameter[] = [
  {
    name: "duration",
    label: "Duration",
    type: "number",
    min: 2,
    max: 30,
    description: "Seconds.",
  },
  {
    name: "resolution",
    label: "Resolution",
    type: "enum",
    options: [
      { value: "480p", label: "480P" },
      { value: "720p", label: "720P" },
      { value: "1080p", label: "1080P" },
    ],
    default: "720p",
  },
  {
    name: "ratio",
    label: "Aspect ratio",
    type: "enum",
    options: [
      { value: "adaptive", label: "Adaptive" },
      { value: "16:9", label: "16:9" },
      { value: "9:16", label: "9:16" },
      { value: "1:1", label: "1:1" },
      { value: "4:3", label: "4:3" },
      { value: "3:4", label: "3:4" },
      { value: "21:9", label: "21:9" },
    ],
    default: "adaptive",
  },
  {
    name: "audio",
    label: "Audio",
    type: "boolean",
    default: true,
  },
  {
    name: "seed",
    label: "Seed",
    type: "number",
  },
  {
    name: "negative_prompt",
    label: "Negative prompt",
    type: "string",
  },
  {
    name: "prompt_extend",
    label: "Prompt extension",
    type: "boolean",
    default: true,
  },
  {
    name: "reference_task_type",
    label: "Reference task",
    type: "enum",
    options: [
      { value: "auto", label: "Auto" },
      { value: "reference", label: "Reference" },
      { value: "edit", label: "Edit" },
      { value: "extend", label: "Extend" },
    ],
    default: "auto",
  },
  {
    name: "watermark",
    label: "Watermark",
    type: "boolean",
    default: false,
  },
]

const alibabaModels: readonly ModelDescriptor[] = [
  {
    id: makeModelId("alibaba", "qwen-image-3.0"),
    provider: "alibaba",
    model: "qwen-image-3.0",
    displayName: "Qwen-Image 3.0",
    kind: "image",
    operations: ["image.text-to-image", "image.image-to-image", "image.edit"],
    parameters: imageParameters,
    inputs: {
      images: { max: 3, required: false },
    },
    description: "Qwen-Image 3.0 text-to-image and image editing.",
  },
  {
    id: makeModelId("alibaba", "wan3.0-video-prime"),
    provider: "alibaba",
    model: "wan3.0-video-prime",
    displayName: "Wan 3.0 Video Prime",
    kind: "video",
    operations: [
      "video.text-to-video",
      "video.image-to-video",
      "video.reference-to-video",
      "video.edit",
    ],
    parameters: videoParameters,
    inputs: {
      images: { max: 5, required: false },
      videos: { max: 3, required: false },
      audios: { max: 1, required: false },
    },
    description: "Wan 3.0 Video Prime all-in-one video generation.",
  },
]

export { alibabaModels }
