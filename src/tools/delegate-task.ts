import * as z from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ProviderRegistry } from "../providers/index.js";
import type { CostTracker } from "../cost/tracker.js";
import type { AppConfig } from "../types.js";

const DEFAULT_SYSTEM_PROMPT = `You are an expert software engineer. Follow these principles:
- Write clean, idiomatic, production-ready code
- Follow the language's conventions and best practices
- Include only the code requested, no extra explanations unless asked
- If the task is ambiguous, make reasonable assumptions and state them briefly`;

export function registerDelegateTask(
  server: McpServer,
  registry: ProviderRegistry,
  costTracker: CostTracker,
  _config: AppConfig,
): void {
  server.registerTool(
    "delegate_task",
    {
      title: "Delegate Task to Worker Model",
      description:
        "Send a coding task to a cheaper/alternative LLM model. Use this to delegate code generation, refactoring, documentation, test creation, and other bulk work to cost-effective worker models.",
      inputSchema: z.object({
        task: z.string().describe("Clear description of the task to perform"),
        context: z
          .string()
          .optional()
          .describe(
            "Relevant code context, file contents, or background information",
          ),
        systemPrompt: z
          .string()
          .optional()
          .describe(
            "Custom system prompt for the worker model. Defaults to a coding-focused prompt.",
          ),
        provider: z
          .string()
          .optional()
          .describe(
            "Provider name (e.g., 'openai', 'glm', 'kimi', 'deepseek', 'minimax'). Uses default if omitted.",
          ),
        model: z
          .string()
          .optional()
          .describe(
            "Specific model ID (e.g., 'gpt-4.1-mini', 'glm-4-flash'). Uses provider default if omitted.",
          ),
        temperature: z
          .number()
          .min(0)
          .max(2)
          .optional()
          .describe("Sampling temperature. Lower = more deterministic."),
        maxTokens: z
          .number()
          .optional()
          .describe("Maximum tokens in the response."),
      }),
    },
    async (args) => {
      try {
        const { provider, model } = registry.resolve(
          args.provider,
          args.model,
        );

        // Build messages
        const userContent = args.context
          ? `${args.task}\n\n---\nContext:\n${args.context}`
          : args.task;

        const response = await provider.complete({
          model,
          messages: [{ role: "user", content: userContent }],
          systemPrompt: args.systemPrompt ?? DEFAULT_SYSTEM_PROMPT,
          temperature: args.temperature,
          maxTokens: args.maxTokens ?? 4096,
        });

        // Find model info for cost calculation
        const modelInfo = provider
          .listModels()
          .find((m) => m.id === model || m.id === response.model);
        const estimatedCost = costTracker.track(response, modelInfo);

        const meta = [
          `Provider: ${response.providerName}`,
          `Model: ${response.model}`,
          `Tokens: ${response.usage.promptTokens} in / ${response.usage.completionTokens} out`,
          `Duration: ${response.durationMs}ms`,
          estimatedCost !== undefined
            ? `Est. cost: $${estimatedCost.toFixed(6)}`
            : "Est. cost: unknown",
        ].join(" | ");

        return {
          content: [
            { type: "text", text: response.content },
            { type: "text", text: `\n---\n${meta}` },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: `Error: ${error instanceof Error ? error.message : String(error)}`,
            },
          ],
          isError: true,
        };
      }
    },
  );
}
