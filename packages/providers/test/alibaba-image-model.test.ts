import { describe, expect, it, vi } from "vitest"

import { AlibabaImageModel } from "../src"

const pixel = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])

describe("AlibabaImageModel", () => {
  it("posts a Qwen image request and downloads the returned images", async () => {
    const fetchMock = vi.fn(
      async (
        input: Parameters<typeof fetch>[0],
        init?: Parameters<typeof fetch>[1]
      ) => {
        if (String(input).endsWith("/multimodal-generation/generation")) {
          expect(init?.method).toBe("POST")
          const body = JSON.parse(String(init?.body)) as {
            model: string
            input: { messages: Array<{ content: unknown[] }> }
            parameters: Record<string, unknown>
          }
          expect(body.model).toBe("qwen-image-3.0")
          expect(body.input.messages[0]?.content).toEqual([
            { text: "a red kite" },
          ])
          expect(body.parameters).toMatchObject({ n: 2, size: "1024*1024" })
          return new Response(
            JSON.stringify({
              request_id: "req_1",
              output: {
                choices: [
                  {
                    finish_reason: "stop",
                    message: {
                      role: "assistant",
                      content: [{ image: "https://img.test/1.png" }],
                    },
                  },
                  {
                    finish_reason: "stop",
                    message: {
                      role: "assistant",
                      content: [{ image: "https://img.test/2.png" }],
                    },
                  },
                ],
              },
              usage: {
                input_image_count: 0,
                output_image_count: 2,
                output_image_type: "png",
              },
            }),
            { status: 200, headers: { "content-type": "application/json" } }
          )
        }
        return new Response(pixel, {
          status: 200,
          headers: { "content-type": "image/png" },
        })
      }
    )

    const model = new AlibabaImageModel("qwen-image-3.0", {
      apiKey: "test-key",
      baseURL: "https://dashscope.test",
      fetch: fetchMock as unknown as typeof fetch,
    })

    const result = await model.doGenerate({
      prompt: "a red kite",
      n: 2,
      size: "1024x1024",
      seed: undefined,
      aspectRatio: undefined,
      files: undefined,
      mask: undefined,
      providerOptions: {},
      headers: undefined,
    })

    expect(result.images).toHaveLength(2)
    expect(result.images[0]).toBeInstanceOf(Uint8Array)
    expect(result.mediaTypes).toEqual(["image/png", "image/png"])
    expect(result.warnings).toEqual([])
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it("sends reference images and provider options", async () => {
    const fetchMock = vi.fn(
      async (
        input: Parameters<typeof fetch>[0],
        init?: Parameters<typeof fetch>[1]
      ) => {
        if (String(input).endsWith("/multimodal-generation/generation")) {
          const body = JSON.parse(String(init?.body)) as {
            model: string
            input: { messages: Array<{ content: unknown[] }> }
            parameters: Record<string, unknown>
          }
          expect(body.input.messages[0]?.content).toEqual([
            { text: "edit this" },
            { image: "https://ref.test/a.png" },
          ])
          expect(body.parameters).toMatchObject({
            negative_prompt: "blurry",
            prompt_extend: false,
            enable_thinking: false,
            watermark: true,
          })
          return new Response(
            JSON.stringify({
              request_id: "req_2",
              output: {
                choices: [
                  {
                    message: {
                      role: "assistant",
                      content: [{ image: "https://img.test/edit.png" }],
                    },
                  },
                ],
              },
              usage: {},
            }),
            { status: 200 }
          )
        }
        return new Response(pixel, {
          status: 200,
          headers: { "content-type": "image/png" },
        })
      }
    )

    const model = new AlibabaImageModel("qwen-image-3.0", {
      apiKey: "test-key",
      baseURL: "https://dashscope.test",
      fetch: fetchMock as unknown as typeof fetch,
    })

    const result = await model.doGenerate({
      prompt: "edit this",
      n: 1,
      size: undefined,
      seed: undefined,
      aspectRatio: undefined,
      files: [{ type: "url", url: "https://ref.test/a.png" }],
      mask: undefined,
      providerOptions: {
        alibaba: {
          negative_prompt: "blurry",
          prompt_extend: false,
          enable_thinking: false,
          watermark: true,
        },
      },
      headers: undefined,
    })

    expect(result.images).toHaveLength(1)
  })
})
