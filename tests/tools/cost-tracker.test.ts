import { describe, it, expect } from "vitest";
import { CostTracker } from "../../src/cost/tracker.js";
import type { CompletionResponse, ModelInfo } from "../../src/types.js";

const mockResponse: CompletionResponse = {
  content: "Hello, world!",
  model: "gpt-4.1-mini",
  usage: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
  finishReason: "stop",
  providerName: "openai",
  durationMs: 500,
};

const mockModelInfo: ModelInfo = {
  id: "gpt-4.1-mini",
  provider: "openai",
  displayName: "GPT-4.1 Mini",
  contextWindow: 1047576,
  costPer1kInputTokens: 0.0004,
  costPer1kOutputTokens: 0.0016,
  capabilities: ["code"],
};

describe("CostTracker", () => {
  it("tracks a single request", () => {
    const tracker = new CostTracker();
    const cost = tracker.track(mockResponse, mockModelInfo);

    expect(cost).toBeDefined();
    // 100/1000 * 0.0004 + 50/1000 * 0.0016 = 0.00004 + 0.00008 = 0.00012
    expect(cost).toBeCloseTo(0.00012, 6);
  });

  it("accumulates costs in summary", () => {
    const tracker = new CostTracker();
    tracker.track(mockResponse, mockModelInfo);
    tracker.track(mockResponse, mockModelInfo);

    const summary = tracker.getSummary();
    expect(summary.totalRequests).toBe(2);
    expect(summary.totalPromptTokens).toBe(200);
    expect(summary.totalCompletionTokens).toBe(100);
    expect(summary.totalEstimatedCostUsd).toBeCloseTo(0.00024, 6);
    expect(summary.byProvider["openai"].requests).toBe(2);
  });

  it("returns undefined cost for unknown models", () => {
    const tracker = new CostTracker();
    const unknownResponse = { ...mockResponse, model: "unknown-model" };
    const cost = tracker.track(unknownResponse);

    expect(cost).toBeUndefined();
  });

  it("resets tracked data", () => {
    const tracker = new CostTracker();
    tracker.track(mockResponse, mockModelInfo);
    tracker.reset();

    const summary = tracker.getSummary();
    expect(summary.totalRequests).toBe(0);
  });
});
