import { describe, expect, it } from "vitest";

import { alibabaModels } from "../src";

describe("alibaba model catalog", () => {
  it("exposes provider/model ids for the first two models", () => {
    expect(alibabaModels.map((model) => model.id)).toEqual([
      "alibaba/qwen-image-3.0",
      "alibaba/wan3.0-video-prime",
    ]);
    expect(alibabaModels.map((model) => model.kind)).toEqual(["image", "video"]);
  });
});

describe("Alibaba media provider", () => {
  it("constructs the first image and video models without network access", async () => {
    const { createAlibabaMediaProvider } = await import("../src");
    const provider = createAlibabaMediaProvider({ apiKey: "test-key" });
    const image = provider.imageModel();
    const video = provider.videoModel();
    expect(image.modelId).toBe("qwen-image-3.0");
    expect(image.specificationVersion).toBe("v4");
    expect(video.modelId).toBe("wan3.0-video-prime");
    expect(video.specificationVersion).toBe("v4");
  });
});
