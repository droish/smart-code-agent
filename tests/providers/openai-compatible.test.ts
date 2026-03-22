import { describe, it, expect, vi, beforeEach } from "vitest";
import { OpenAICompatibleProvider } from "../../src/providers/openai-compatible.js";
import type { ProviderConfig } from "../../src/types.js";

const mockConfig: ProviderConfig = {
  type: "openai-compatible",
  name: "test-provider",
  apiKey: "test-key",
  baseUrl: "https://api.example.com/v1",
  models: [
    {
      id: "test-model",
      provider: "test-provider",
      displayName: "Test Model",
      contextWindow: 32000,
      costPer1kInputTokens: 0.001,
      costPer1kOutputTokens: 0.002,
      capabilities: ["code", "chat"],
    },
  ],
  enabled: true,
  defaultModel: "test-model",
};

describe("OpenAICompatibleProvider", () => {
  it("initializes with correct name", () => {
    const provider = new OpenAICompatibleProvider(mockConfig);
    expect(provider.name).toBe("test-provider");
  });

  it("lists configured models", () => {
    const provider = new OpenAICompatibleProvider(mockConfig);
    const models = provider.listModels();

    expect(models).toHaveLength(1);
    expect(models[0].id).toBe("test-model");
    expect(models[0].provider).toBe("test-provider");
    expect(models[0].capabilities).toContain("code");
  });
});
