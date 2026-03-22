// --- Chat message types ---

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

// --- Provider abstraction ---

export interface CompletionRequest {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface CompletionResponse {
  content: string;
  model: string;
  usage: TokenUsage;
  finishReason: string;
  providerName: string;
  durationMs: number;
}

export interface LLMProvider {
  readonly name: string;
  complete(request: CompletionRequest): Promise<CompletionResponse>;
  listModels(): ModelInfo[];
  isAvailable(): Promise<boolean>;
}

// --- Model catalog ---

export interface ModelInfo {
  id: string;
  provider: string;
  displayName: string;
  contextWindow: number;
  costPer1kInputTokens?: number;
  costPer1kOutputTokens?: number;
  capabilities: string[];
}

// --- Configuration ---

export interface ProviderConfig {
  type: "openai-compatible" | "google";
  name: string;
  apiKey?: string;
  baseUrl: string;
  models: ModelInfo[];
  enabled: boolean;
  defaultModel?: string;
}

export interface AppConfig {
  providers: ProviderConfig[];
  defaultProvider?: string;
  defaultModel?: string;
  costTracking: boolean;
}
