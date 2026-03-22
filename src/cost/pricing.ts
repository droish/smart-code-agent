// Known per-token pricing (USD per 1k tokens) — updated periodically
// Users can override via config file's costPer1kInputTokens / costPer1kOutputTokens

export interface ModelPricing {
  inputPer1k: number;
  outputPer1k: number;
}

const KNOWN_PRICING: Record<string, ModelPricing> = {
  // OpenAI
  "gpt-4.1": { inputPer1k: 0.002, outputPer1k: 0.008 },
  "gpt-4.1-mini": { inputPer1k: 0.0004, outputPer1k: 0.0016 },
  "gpt-4.1-nano": { inputPer1k: 0.0001, outputPer1k: 0.0004 },
  "gpt-4o": { inputPer1k: 0.0025, outputPer1k: 0.01 },
  "gpt-4o-mini": { inputPer1k: 0.00015, outputPer1k: 0.0006 },
  "o3-mini": { inputPer1k: 0.0011, outputPer1k: 0.0044 },

  // DeepSeek
  "deepseek-chat": { inputPer1k: 0.00027, outputPer1k: 0.0011 },
  "deepseek-reasoner": { inputPer1k: 0.00055, outputPer1k: 0.0022 },

  // GLM / Zhipu
  "glm-4-flash": { inputPer1k: 0.0001, outputPer1k: 0.0001 },
  "glm-4": { inputPer1k: 0.001, outputPer1k: 0.001 },
  "glm-4-plus": { inputPer1k: 0.005, outputPer1k: 0.005 },

  // Kimi / Moonshot
  "moonshot-v1-8k": { inputPer1k: 0.001, outputPer1k: 0.001 },
  "moonshot-v1-32k": { inputPer1k: 0.002, outputPer1k: 0.002 },
  "moonshot-v1-128k": { inputPer1k: 0.006, outputPer1k: 0.006 },

  // Minimax
  "abab6.5s-chat": { inputPer1k: 0.001, outputPer1k: 0.001 },

  // Google
  "gemini-2.5-flash": { inputPer1k: 0.00015, outputPer1k: 0.0006 },
  "gemini-2.5-pro": { inputPer1k: 0.00125, outputPer1k: 0.01 },
};

export function getModelPricing(modelId: string): ModelPricing | undefined {
  return KNOWN_PRICING[modelId];
}

export function estimateCost(
  modelId: string,
  promptTokens: number,
  completionTokens: number,
  customInputPer1k?: number,
  customOutputPer1k?: number,
): number | undefined {
  const inputRate = customInputPer1k ?? getModelPricing(modelId)?.inputPer1k;
  const outputRate = customOutputPer1k ?? getModelPricing(modelId)?.outputPer1k;

  if (inputRate === undefined || outputRate === undefined) {
    return undefined;
  }

  return (promptTokens / 1000) * inputRate + (completionTokens / 1000) * outputRate;
}
