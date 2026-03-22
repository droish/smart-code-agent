import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

// Mock fs and os to isolate from real filesystem
vi.mock("node:fs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs")>();
  return {
    ...actual,
    existsSync: vi.fn(() => false),
    readFileSync: vi.fn(() => "{}"),
  };
});

vi.mock("node:os", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:os")>();
  return {
    ...actual,
    homedir: vi.fn(() => "/tmp/__test_home__"),
  };
});

import { loadConfig } from "../src/config.js";

describe("loadConfig", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.OPENAI_API_KEY;
    delete process.env.GLM_API_KEY;
    delete process.env.KIMI_API_KEY;
    delete process.env.DEEPSEEK_API_KEY;
    delete process.env.MINIMAX_API_KEY;
    delete process.env.SMART_CODE_AGENT_CONFIG;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("returns empty providers when no keys are set", () => {
    const config = loadConfig();
    expect(config.providers).toHaveLength(0);
    expect(config.costTracking).toBe(true);
  });

  it("auto-detects OpenAI provider from env var", () => {
    process.env.OPENAI_API_KEY = "sk-test-key";
    const config = loadConfig();

    expect(config.providers).toHaveLength(1);
    expect(config.providers[0].name).toBe("openai");
    expect(config.providers[0].apiKey).toBe("sk-test-key");
    expect(config.providers[0].baseUrl).toBe("https://api.openai.com/v1");
    expect(config.providers[0].enabled).toBe(true);
    expect(config.defaultProvider).toBe("openai");
  });

  it("auto-detects GLM provider from env var", () => {
    process.env.GLM_API_KEY = "glm-test-key";
    const config = loadConfig();

    expect(config.providers).toHaveLength(1);
    expect(config.providers[0].name).toBe("glm");
    expect(config.providers[0].apiKey).toBe("glm-test-key");
    expect(config.providers[0].baseUrl).toBe(
      "https://open.bigmodel.cn/api/paas/v4",
    );
  });

  it("auto-detects multiple providers", () => {
    process.env.OPENAI_API_KEY = "sk-test";
    process.env.GLM_API_KEY = "glm-test";
    process.env.DEEPSEEK_API_KEY = "ds-test";
    const config = loadConfig();

    expect(config.providers).toHaveLength(3);
    const names = config.providers.map((p) => p.name);
    expect(names).toContain("openai");
    expect(names).toContain("glm");
    expect(names).toContain("deepseek");
  });

  it("includes models in auto-detected providers", () => {
    process.env.OPENAI_API_KEY = "sk-test";
    const config = loadConfig();

    const models = config.providers[0].models;
    expect(models.length).toBeGreaterThan(0);
    expect(models[0].id).toBeDefined();
    expect(models[0].provider).toBe("openai");
    expect(models[0].capabilities).toContain("code");
  });
});
