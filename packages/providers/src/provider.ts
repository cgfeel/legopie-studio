import { createAlibaba } from "@ai-sdk/alibaba"
import { AlibabaImageModel } from "./alibaba-image-model"

import type { AlibabaImageModelConfig } from "./alibaba-image-model"

const DEFAULT_BASE_URL = "https://dashscope-intl.aliyuncs.com"

function createAlibabaMediaProvider(
  options: AlibabaMediaProviderOptions
): AlibabaMediaProvider {
  const baseURL = trimTrailingSlash(options.baseURL ?? DEFAULT_BASE_URL)
  const videoBaseURL = trimTrailingSlash(options.videoBaseURL ?? baseURL)
  const provider = createAlibaba({
    apiKey: options.apiKey,
    baseURL: `${baseURL}/compatible-mode/v1`,
    videoBaseURL,
    headers: options.headers,
    fetch: options.fetch,
  })

  const imageConfig: AlibabaImageModelConfig = {
    apiKey: options.apiKey,
    baseURL,
    headers: options.headers,
    fetch: options.fetch,
  }

  return {
    name: "alibaba",
    imageModel: (modelId = "qwen-image-3.0") =>
      new AlibabaImageModel(modelId, imageConfig),
    videoModel: (modelId = "wan3.0-video-prime") => provider.video(modelId),
  }
}

function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "")
}

export { createAlibabaMediaProvider }

export interface AlibabaMediaProviderOptions {
  apiKey: string
  /** Native DashScope endpoint, e.g. https://dashscope-intl.aliyuncs.com */
  baseURL?: string
  /** Optional DashScope native video endpoint override. */
  videoBaseURL?: string
  headers?: Record<string, string>
  fetch?: typeof fetch
}

export interface AlibabaMediaProvider {
  readonly name: "alibaba"
  imageModel(modelId?: string): AlibabaImageModel
  videoModel(
    modelId?: string
  ): ReturnType<ReturnType<typeof createAlibaba>["video"]>
}
