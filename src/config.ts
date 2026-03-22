import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import type { AppConfig, ProviderConfig, ModelInfo } from "./types.js";
import { ConfigError } from "./utils/errors.js";
import { log } from "./utils/logger.js";

// Known provider base URLs
const PROVIDER_DEFAULTS: Record<
  string,
  { baseUrl: string; envKey: string; defaultModel: string; models: ModelInfo[] }
> = {
  openai: {
    baseUrl: "https://api.openai.com/v1",
    envKey: "OPENAI_API_KEY",
    defaultModel: "gpt-4.1-mini",
    models: [
      {
        id: "gpt-4.1-mini",
        provider: "openai",
        displayName: "GPT-4.1 Mini",
        contextWindow: 1047576,
        costPer1kInputTokens: 0.0004,
        costPer1kOutputTokens: 0.0016,
        capabilities: ["code", "chat", "reasoning"],
      },
      {
        id: "gpt-4.1-nano",
        provider: "openai",
        displayName: "GPT-4.1 Nano",
        contextWindow: 1047576,
        costPer1kInputTokens: 0.0001,
        costPer1kOutputTokens: 0.0004,
        capabilities: ["code", "chat"],
      },
    ],
  },
  glm: {
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    envKey: "GLM_API_KEY",
    defaultModel: "glm-4-flash",
    models: [
      {
        id: "glm-4-flash",
        provider: "glm",
        displayName: "GLM-4 Flash",
        contextWindow: 128000,
        costPer1kInputTokens: 0.0001,
        costPer1kOutputTokens: 0.0001,
        capabilities: ["code", "chat"],
      },
      {
        id: "glm-4-plus",
        provider: "glm",
        displayName: "GLM-4 Plus",
        contextWindow: 128000,
        costPer1kInputTokens: 0.005,
        costPer1kOutputTokens: 0.005,
        capabilities: ["code", "chat", "reasoning"],
      },
    ],
  },
  kimi: {
    baseUrl: "https://api.moonshot.cn/v1",
    envKey: "KIMI_API_KEY",
    defaultModel: "moonshot-v1-8k",
    models: [
      {
        id: "moonshot-v1-8k",
        provider: "kimi",
        displayName: "Moonshot V1 8K",
        contextWindow: 8192,
        costPer1kInputTokens: 0.001,
        costPer1kOutputTokens: 0.001,
        capabilities: ["code", "chat"],
      },
    ],
  },
  deepseek: {
    baseUrl: "https://api.deepseek.com/v1",
    envKey: "DEEPSEEK_API_KEY",
    defaultModel: "deepseek-chat",
    models: [
      {
        id: "deepseek-chat",
        provider: "deepseek",
        displayName: "DeepSeek Chat",
        contextWindow: 64000,
        costPer1kInputTokens: 0.00027,
        costPer1kOutputTokens: 0.0011,
        capabilities: ["code", "chat", "reasoning"],
      },
    ],
  },
  minimax: {
    baseUrl: "https://api.minimax.chat/v1",
    envKey: "MINIMAX_API_KEY",
    defaultModel: "abab6.5s-chat",
    models: [
      {
        id: "abab6.5s-chat",
        provider: "minimax",
        displayName: "Minimax ABAB 6.5s",
        contextWindow: 245760,
        costPer1kInputTokens: 0.001,
        costPer1kOutputTokens: 0.001,
        capabilities: ["code", "chat"],
      },
    ],
  },
};

function findConfigFile(): string | undefined {
  // 1. Explicit env var
  const envPath = process.env.SMART_CODE_AGENT_CONFIG;
  if (envPath && existsSync(envPath)) return envPath;

  // 2. Home directory config
  const homePath = join(homedir(), ".smart-code-agent", "config.json");
  if (existsSync(homePath)) return homePath;

  // 3. CWD config
  const cwdPath = join(process.cwd(), "smart-code-agent.config.json");
  if (existsSync(cwdPath)) return cwdPath;

  return undefined;
}

function loadConfigFile(path: string): Partial<AppConfig> {
  try {
    const raw = readFileSync(path, "utf-8");
    return JSON.parse(raw) as Partial<AppConfig>;
  } catch (error) {
    throw new ConfigError(
      `Failed to load config from ${path}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

function autoDetectProviders(): ProviderConfig[] {
  const configs: ProviderConfig[] = [];

  for (const [name, defaults] of Object.entries(PROVIDER_DEFAULTS)) {
    const apiKey = process.env[defaults.envKey];
    if (apiKey) {
      log("info", `Auto-detected provider: ${name} (via ${defaults.envKey})`);
      configs.push({
        type: "openai-compatible",
        name,
        apiKey,
        baseUrl: defaults.baseUrl,
        models: defaults.models,
        enabled: true,
        defaultModel: defaults.defaultModel,
      });
    }
  }

  return configs;
}

function resolveApiKey(providerName: string): string | undefined {
  // 1. Check known provider env var
  const defaults = PROVIDER_DEFAULTS[providerName];
  if (defaults) {
    const key = process.env[defaults.envKey];
    if (key) return key;
  }

  // 2. Check generic <PROVIDER>_API_KEY env var
  const genericEnvKey = `${providerName.toUpperCase()}_API_KEY`;
  const genericKey = process.env[genericEnvKey];
  if (genericKey) return genericKey;

  // 3. Check OpenCode auth.json (if installed)
  const openCodeAuth = join(
    homedir(),
    ".local",
    "share",
    "opencode",
    "auth.json",
  );
  if (existsSync(openCodeAuth)) {
    try {
      const auth = JSON.parse(readFileSync(openCodeAuth, "utf-8"));
      if (auth[providerName]?.key) {
        log("info", `Using API key from OpenCode auth for provider '${providerName}'`);
        return auth[providerName].key;
      }
    } catch {
      // Ignore parse errors
    }
  }

  return undefined;
}

export function loadConfig(): AppConfig {
  const configPath = findConfigFile();

  if (configPath) {
    log("info", `Loading config from ${configPath}`);
    const fileConfig = loadConfigFile(configPath);

    // Inject API keys from env vars or OpenCode auth (never store keys in config file)
    const providers = (fileConfig.providers ?? []).map((p) => {
      if (!p.apiKey) {
        p.apiKey = resolveApiKey(p.name);
      }
      return p;
    });

    return {
      providers,
      defaultProvider: fileConfig.defaultProvider,
      defaultModel: fileConfig.defaultModel,
      costTracking: fileConfig.costTracking ?? true,
    };
  }

  // Zero-config: auto-detect from env vars
  log("info", "No config file found, auto-detecting providers from env vars");
  const providers = autoDetectProviders();

  if (providers.length === 0) {
    log(
      "warn",
      "No providers configured. Set API keys (OPENAI_API_KEY, GLM_API_KEY, etc.) or create a config file.",
    );
  }

  return {
    providers,
    defaultProvider: providers[0]?.name,
    defaultModel: providers[0]?.defaultModel,
    costTracking: true,
  };
}
