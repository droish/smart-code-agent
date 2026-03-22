import type { LLMProvider, ModelInfo, ProviderConfig } from "../types.js";
import { OpenAICompatibleProvider } from "./openai-compatible.js";
import { ModelNotFoundError } from "../utils/errors.js";

export class ProviderRegistry {
  private providers: Map<string, LLMProvider> = new Map();
  private defaultProviderName?: string;
  private defaultModelId?: string;

  register(config: ProviderConfig): void {
    if (!config.enabled) return;

    const provider =
      config.type === "openai-compatible"
        ? new OpenAICompatibleProvider(config)
        : new OpenAICompatibleProvider(config); // TODO: add GoogleProvider

    this.providers.set(config.name, provider);
  }

  setDefaults(providerName?: string, modelId?: string): void {
    this.defaultProviderName = providerName;
    this.defaultModelId = modelId;
  }

  get(name: string): LLMProvider | undefined {
    return this.providers.get(name);
  }

  getAll(): LLMProvider[] {
    return Array.from(this.providers.values());
  }

  getDefault(): LLMProvider {
    if (this.defaultProviderName) {
      const provider = this.providers.get(this.defaultProviderName);
      if (provider) return provider;
    }
    const first = this.providers.values().next();
    if (first.done) {
      throw new Error("No providers configured");
    }
    return first.value;
  }

  getDefaultModelId(): string | undefined {
    return this.defaultModelId;
  }

  getAllModels(): ModelInfo[] {
    const models: ModelInfo[] = [];
    for (const provider of this.providers.values()) {
      models.push(...provider.listModels());
    }
    return models;
  }

  resolve(
    providerName?: string,
    modelId?: string,
  ): { provider: LLMProvider; model: string } {
    // Determine provider
    let provider: LLMProvider;
    if (providerName) {
      const found = this.providers.get(providerName);
      if (!found) {
        throw new ModelNotFoundError(
          providerName,
          "No such provider registered",
        );
      }
      provider = found;
    } else {
      provider = this.getDefault();
    }

    // Determine model
    let model: string;
    if (modelId) {
      model = modelId;
    } else if (this.defaultModelId) {
      model = this.defaultModelId;
    } else {
      const models = provider.listModels();
      if (models.length === 0) {
        throw new ModelNotFoundError("(none)", provider.name);
      }
      model = models[0].id;
    }

    return { provider, model };
  }
}
