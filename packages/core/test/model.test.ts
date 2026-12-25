import { describe, expect, it } from "vitest";

import { canTransition, isTerminalStatus, makeModelId, parseModelId } from "../src";

describe("model ids", () => {
  it("uses provider/model as the id", () => {
    const id = makeModelId("alibaba", "qwen-image-3.0");
    expect(id).toBe("alibaba/qwen-image-3.0");
    expect(parseModelId(id)).toEqual({
      provider: "alibaba",
      model: "qwen-image-3.0",
    });
  });

  it("rejects malformed ids", () => {
    expect(() => makeModelId("", "model")).toThrow();
    expect(() => makeModelId("provider/name", "model")).toThrow();
    expect(() => parseModelId("model")).toThrow();
    expect(() => parseModelId("provider/")).toThrow();
    expect(() => parseModelId("provider/name/model")).toThrow();
  });
});

describe("job state", () => {
  it("allows the expected transitions", () => {
    expect(canTransition("queued", "running")).toBe(true);
    expect(canTransition("running", "succeeded")).toBe(true);
    expect(canTransition("queued", "succeeded")).toBe(false);
    expect(canTransition("succeeded", "running")).toBe(false);
  });

  it("treats only terminal states as terminal", () => {
    expect(isTerminalStatus("queued")).toBe(false);
    expect(isTerminalStatus("running")).toBe(false);
    expect(isTerminalStatus("succeeded")).toBe(true);
    expect(isTerminalStatus("failed")).toBe(true);
    expect(isTerminalStatus("canceled")).toBe(true);
  });
});
