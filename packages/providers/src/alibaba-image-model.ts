import { z } from "zod"

import type {
  ImageModelV4,
  ImageModelV4CallOptions,
  ImageModelV4File,
  ImageModelV4Result,
} from "@ai-sdk/provider"

const imageResponseSchema = z.object({
  request_id: z.string().optional(),
  output: z.object({
    rewrite_status: z.string().nullish(),
    choices: z.array(
      z.object({
        finish_reason: z.string().nullish(),
        message: z.object({
          role: z.string(),
          content: z.array(z.object({ image: z.string() })),
        }),
      })
    ),
  }),
  usage: z
    .object({
      output_width: z.number().optional(),
      output_height: z.number().optional(),
      input_image_count: z.number().optional(),
      input_image_type: z.string().optional(),
      output_image_count: z.number().optional(),
      output_image_type: z.string().optional(),
    })
    .optional(),
})

function buildImageBody(
  modelId: string,
  prompt: string | undefined,
  images: Array<{ image: string }>,
  options: ImageModelV4CallOptions,
  alibabaOptions: AlibabaImageModelOptions
) {
  const parameters: Record<string, unknown> = {
    n: options.n ?? alibabaOptions.n,
    seed: options.seed ?? alibabaOptions.seed,
    size: convertSize(options.size ?? alibabaOptions.size),
    enable_thinking: alibabaOptions.enableThinking,
    negative_prompt: alibabaOptions.negativePrompt,
    prompt_extend: alibabaOptions.promptExtend,
    prompt_extend_model: alibabaOptions.promptExtendModel,
    watermark: alibabaOptions.watermark,
  }
  for (const [key, value] of Object.entries(parameters)) {
    if (value === undefined) delete parameters[key]
  }

  return {
    model: modelId,
    input: {
      messages: [
        {
          role: "user",
          content: [{ text: prompt ?? "" }, ...images],
        },
      ],
    },
    parameters,
  }
}

function parseImageOptions(
  providerOptions: ImageModelV4CallOptions["providerOptions"]
): AlibabaImageModelOptions {
  const raw = providerOptions?.alibaba
  if (raw == null) return {}
  const object = raw as Record<string, unknown>

  return {
    negativePrompt: stringOption(object, "negativePrompt", "negative_prompt"),
    promptExtend: booleanOption(object, "promptExtend", "prompt_extend"),
    promptExtendModel: promptExtendModelOption(object),
    enableThinking: booleanOption(object, "enableThinking", "enable_thinking"),
    watermark: booleanOption(object, "watermark", "watermark"),
    size: typeof object.size === "string" ? object.size : undefined,
    n: typeof object.n === "number" ? object.n : undefined,
    seed: typeof object.seed === "number" ? object.seed : undefined,
  }
}

function stringOption(
  object: Record<string, unknown>,
  primary: string,
  fallback: string
): string | undefined {
  const value = object[primary] ?? object[fallback]
  return typeof value === "string" ? value : undefined
}

function booleanOption(
  object: Record<string, unknown>,
  primary: string,
  fallback: string
): boolean | undefined {
  const value = object[primary] ?? object[fallback]
  return typeof value === "boolean" ? value : undefined
}

function promptExtendModelOption(
  object: Record<string, unknown>
): "direct" | "agent" | undefined {
  const value = object.promptExtendModel ?? object.prompt_extend_model
  return value === "direct" || value === "agent" ? value : undefined
}

function convertSize(size: string | undefined): string | undefined {
  return size?.replace(/(\d+)x(\d+)/, "$1*$2")
}

function bytesToBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64")
}

function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "")
}

function imageSource(file: ImageModelV4File): string {
  if (file.type === "url") return file.url
  if (typeof file.data === "string") return file.data

  return `data:${file.mediaType};base64,${bytesToBase64(file.data)}`
}

async function errorMessage(
  response: Response,
  prefix: string
): Promise<string> {
  const body = await response.text()
  try {
    const json = JSON.parse(body) as { message?: string; code?: string }
    return `${prefix} (${response.status}): ${json.message ?? json.code ?? body}`
  } catch {
    return `${prefix} (${response.status}): ${body.slice(0, 500)}`
  }
}

class AlibabaImageModel implements ImageModelV4 {
  readonly specificationVersion = "v4" as const
  readonly provider: string
  readonly supportsFileInputs = true
  readonly supportsMaskInputs = false

  get maxImagesPerCall(): number {
    return 6
  }

  constructor(
    readonly modelId: string,
    private readonly config: AlibabaImageModelConfig
  ) {
    this.provider = config.provider ?? "alibaba.image"
  }

  async doGenerate(
    options: ImageModelV4CallOptions
  ): Promise<ImageModelV4Result> {
    const warnings: ImageModelV4Result["warnings"] = []
    if (options.aspectRatio != null) {
      warnings.push({
        type: "unsupported",
        feature: "aspectRatio",
        details:
          "Alibaba image generation uses an explicit size; aspectRatio is ignored.",
      })
    }
    if (options.mask != null) {
      warnings.push({
        type: "unsupported",
        feature: "mask",
        details: "Alibaba image generation does not support mask inputs.",
      })
    }

    const files = options.files ?? []
    if (files.length > 3) {
      warnings.push({
        type: "unsupported",
        feature: "files",
        details:
          "Alibaba image generation accepts at most three reference images; extra files are ignored.",
      })
    }

    const alibabaOptions = parseImageOptions(options.providerOptions)
    const images = files
      .slice(0, 3)
      .map((file) => ({ image: imageSource(file) }))

    const response = await (this.config.fetch ?? fetch)(
      `${trimTrailingSlash(this.config.baseURL)}/api/v1/services/aigc/multimodal-generation/generation`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          "Content-Type": "application/json",
          ...this.config.headers,
          ...options.headers,
        },
        body: JSON.stringify(
          buildImageBody(
            this.modelId,
            options.prompt,
            images,
            options,
            alibabaOptions
          )
        ),
        signal: options.abortSignal,
      }
    )

    if (!response.ok) {
      throw new Error(
        await errorMessage(response, "Alibaba image request failed")
      )
    }

    const parsed = imageResponseSchema.safeParse(await response.json())
    if (!parsed.success) {
      throw new Error(`Invalid Alibaba image response: ${parsed.error.message}`)
    }
    const data = parsed.data
    const imageUrls = data.output.choices.flatMap((choice) =>
      choice.message.content.map((content) => content.image)
    )
    if (imageUrls.length === 0) {
      throw new Error("Alibaba image response contained no images")
    }

    const downloaded = await Promise.all(
      imageUrls.map(async (image) => {
        if (image.startsWith("data:")) {
          const match = /^data:([^;]+);base64,(.*)$/s.exec(image)
          if (match?.[1] && match[2]) {
            return {
              data: Buffer.from(match[2], "base64"),
              mediaType: match[1],
            }
          }
        }
        if (/^https?:\/\//.test(image)) {
          const fileResponse = await (this.config.fetch ?? fetch)(image, {
            signal: options.abortSignal,
          })
          if (!fileResponse.ok) {
            throw new Error(
              await errorMessage(fileResponse, "Alibaba image download failed")
            )
          }
          return {
            data: new Uint8Array(await fileResponse.arrayBuffer()),
            mediaType: fileResponse.headers.get("content-type") ?? undefined,
          }
        }
        return {
          data: Buffer.from(image, "base64"),
          mediaType: undefined,
        }
      })
    )

    return {
      images: downloaded.map((image) => image.data),
      mediaTypes: downloaded.map((image) => image.mediaType),
      warnings,
      response: {
        headers: Object.fromEntries(response.headers.entries()),
        modelId: this.modelId,
        timestamp: new Date(),
      },
      providerMetadata: {
        alibaba: {
          images: data.output.choices.map((choice) => ({
            image: choice.message.content.map((content) => content.image),
            finishReason: choice.finish_reason,
          })),
          usage: data.usage ?? {},
          requestId: data.request_id,
        },
      },
    }
  }
}

export { AlibabaImageModel }

export interface AlibabaImageModelConfig {
  provider?: string
  baseURL: string
  apiKey: string
  headers?: Record<string, string>
  fetch?: FetchLike
}

export interface AlibabaImageModelOptions {
  negativePrompt?: string
  promptExtend?: boolean
  promptExtendModel?: "direct" | "agent"
  enableThinking?: boolean
  watermark?: boolean
  size?: string
  n?: number
  seed?: number
}

type FetchLike = typeof fetch
