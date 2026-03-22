import { describe, it, expect } from "vitest";
import { ProviderRegistry } from "../../src/providers/index.js";
import type { ProviderConfig } from "../../src/types.js";

const openaiConfig: ProviderConfig = {
  type: "openai-compatible",
  name: "openai",
  apiKey: "sk-test",
  baseUrl: "https://api.openai.com/v1",
  models: [
    {
      id: "gpt-4.1-mini",
      provider: "openai",
      displayName: "GPT-4.1 Mini",
      contextWindow: 1047576,
      capabilities: ["code", "chat"],
    },
  ],
  enabled: true,
  defaultModel: "gpt-4.1-mini",
};

const glmConfig: ProviderConfig = {
  type: "openai-compatible",
  name: "glm",
  apiKey: "glm-test",
  baseUrl: "https://open.bigmodel.cn/api/paas/v4",
  models: [
    {
      id: "glm-4-flash",
      provider: "glm",
      displayName: "GLM-4 Flash",
      contextWindow: 128000,
      capabilities: ["code", "chat"],
    },
  ],
  enabled: true,
  defaultModel: "glm-4-flash",
};

describe("ProviderRegistry", () => {
  it("registers enabled providers", () => {
    const registry = new ProviderRegistry();
    registry.register(openaiConfig);
    registry.register(glmConfig);

    expect(registry.getAll()).toHaveLength(2);
    expect(registry.get("openai")).toBeDefined();
    expect(registry.get("glm")).toBeDefined();
  });

  it("skips disabled providers", () => {
    const registry = new ProviderRegistry();
    registry.register({ ...openaiConfig, enabled: false });

    expect(registry.getAll()).toHaveLength(0);
    expect(registry.get("openai")).toBeUndefined();
  });

  it("resolves default provider", () => {
    const registry = new ProviderRegistry();
    registry.register(openaiConfig);
    registry.register(glmConfig);
    registry.setDefaults("glm", "glm-4-flash");

    const result = registry.resolve();
    expect(result.provider.name).toBe("glm");
    expect(result.model).toBe("glm-4-flash");
  });

  it("resolves explicit provider and model", () => {
    const registry = new ProviderRegistry();
    registry.register(openaiConfig);
    registry.register(glmConfig);

    const result = registry.resolve("openai", "gpt-4.1-mini");
    expect(result.provider.name).toBe("openai");
    expect(result.model).toBe("gpt-4.1-mini");
  });

  it("falls back to first provider if no default set", () => {
    const registry = new ProviderRegistry();
    registry.register(openaiConfig);

    const result = registry.resolve();
    expect(result.provider.name).toBe("openai");
    expect(result.model).toBe("gpt-4.1-mini");
  });

  it("throws on unknown provider", () => {
    const registry = new ProviderRegistry();
    registry.register(openaiConfig);

    expect(() => registry.resolve("unknown")).toThrow("not found");
  });

  it("lists all models across providers", () => {
    const registry = new ProviderRegistry();
    registry.register(openaiConfig);
    registry.register(glmConfig);

    const models = registry.getAllModels();
    expect(models).toHaveLength(2);
    expect(models.map((m) => m.id)).toContain("gpt-4.1-mini");
    expect(models.map((m) => m.id)).toContain("glm-4-flash");
  });
});
