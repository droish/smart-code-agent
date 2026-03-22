import OpenAI from "openai";
import type {
  LLMProvider,
  CompletionRequest,
  CompletionResponse,
  ModelInfo,
  ProviderConfig,
} from "../types.js";
import { ProviderError } from "../utils/errors.js";

export class OpenAICompatibleProvider implements LLMProvider {
  readonly name: string;
  private client: OpenAI;
  private config: ProviderConfig;

  constructor(config: ProviderConfig) {
    this.name = config.name;
    this.config = config;
    this.client = new OpenAI({
      apiKey: config.apiKey ?? "not-needed",
      baseURL: config.baseUrl,
    });
  }

  async complete(request: CompletionRequest): Promise<CompletionResponse> {
    const messages: OpenAI.ChatCompletionMessageParam[] = [];

    if (request.systemPrompt) {
      messages.push({ role: "system", content: request.systemPrompt });
    }
    for (const msg of request.messages) {
      messages.push({ role: msg.role, content: msg.content });
    }

    const start = Date.now();
    try {
      const response = await this.client.chat.completions.create({
        model: request.model,
        messages,
        temperature: request.temperature,
        max_tokens: request.maxTokens,
      });

      const durationMs = Date.now() - start;
      const choice = response.choices[0];

      return {
        content: choice?.message?.content ?? "",
        model: response.model,
        usage: {
          promptTokens: response.usage?.prompt_tokens ?? 0,
          completionTokens: response.usage?.completion_tokens ?? 0,
          totalTokens: response.usage?.total_tokens ?? 0,
        },
        finishReason: choice?.finish_reason ?? "unknown",
        providerName: this.name,
        durationMs,
      };
    } catch (error) {
      throw new ProviderError(this.name, error);
    }
  }

  listModels(): ModelInfo[] {
    return this.config.models;
  }

  async isAvailable(): Promise<boolean> {
    try {
      // Try listing models as a health check
      await this.client.models.list();
      return true;
    } catch {
      return false;
    }
  }
}
