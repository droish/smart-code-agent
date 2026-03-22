import type { CompletionResponse, ModelInfo } from "../types.js";
import { estimateCost } from "./pricing.js";

export interface CostEntry {
  provider: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  estimatedCostUsd?: number;
  timestamp: number;
}

export interface CostSummary {
  totalRequests: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalEstimatedCostUsd: number;
  byProvider: Record<
    string,
    {
      requests: number;
      promptTokens: number;
      completionTokens: number;
      estimatedCostUsd: number;
    }
  >;
}

export class CostTracker {
  private entries: CostEntry[] = [];

  track(response: CompletionResponse, modelInfo?: ModelInfo): number | undefined {
    const cost = estimateCost(
      response.model,
      response.usage.promptTokens,
      response.usage.completionTokens,
      modelInfo?.costPer1kInputTokens,
      modelInfo?.costPer1kOutputTokens,
    );

    this.entries.push({
      provider: response.providerName,
      model: response.model,
      promptTokens: response.usage.promptTokens,
      completionTokens: response.usage.completionTokens,
      estimatedCostUsd: cost,
      timestamp: Date.now(),
    });

    return cost;
  }

  getSummary(): CostSummary {
    const byProvider: CostSummary["byProvider"] = {};
    let totalRequests = 0;
    let totalPromptTokens = 0;
    let totalCompletionTokens = 0;
    let totalCost = 0;

    for (const entry of this.entries) {
      totalRequests++;
      totalPromptTokens += entry.promptTokens;
      totalCompletionTokens += entry.completionTokens;
      totalCost += entry.estimatedCostUsd ?? 0;

      if (!byProvider[entry.provider]) {
        byProvider[entry.provider] = {
          requests: 0,
          promptTokens: 0,
          completionTokens: 0,
          estimatedCostUsd: 0,
        };
      }
      const p = byProvider[entry.provider];
      p.requests++;
      p.promptTokens += entry.promptTokens;
      p.completionTokens += entry.completionTokens;
      p.estimatedCostUsd += entry.estimatedCostUsd ?? 0;
    }

    return {
      totalRequests,
      totalPromptTokens,
      totalCompletionTokens,
      totalEstimatedCostUsd: totalCost,
      byProvider,
    };
  }

  reset(): void {
    this.entries = [];
  }
}
