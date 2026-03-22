import * as z from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ProviderRegistry } from "../providers/index.js";

export function registerListModels(
  server: McpServer,
  registry: ProviderRegistry,
): void {
  server.registerTool(
    "list_models",
    {
      title: "List Available Worker Models",
      description:
        "List all configured LLM models available for task delegation, with their capabilities and cost information.",
      inputSchema: z.object({
        provider: z
          .string()
          .optional()
          .describe("Filter by provider name (e.g., 'openai', 'glm')"),
        capability: z
          .string()
          .optional()
          .describe(
            "Filter by capability (e.g., 'code', 'reasoning', 'chat')",
          ),
      }),
    },
    async (args) => {
      let models = registry.getAllModels();

      if (args.provider) {
        models = models.filter((m) => m.provider === args.provider);
      }
      if (args.capability) {
        models = models.filter((m) =>
          m.capabilities.includes(args.capability!),
        );
      }

      if (models.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: "No models found matching the given filters. Check your provider configuration.",
            },
          ],
        };
      }

      const lines = models.map((m) => {
        const cost =
          m.costPer1kInputTokens !== undefined
            ? `$${m.costPer1kInputTokens}/1k in, $${m.costPer1kOutputTokens}/1k out`
            : "pricing unknown";
        return [
          `- **${m.displayName}** (\`${m.id}\`)`,
          `  Provider: ${m.provider} | Context: ${(m.contextWindow / 1000).toFixed(0)}k | ${cost}`,
          `  Capabilities: ${m.capabilities.join(", ")}`,
        ].join("\n");
      });

      const defaultModel = registry.getDefaultModelId();
      const header = defaultModel
        ? `Available models (default: \`${defaultModel}\`):\n`
        : "Available models:\n";

      return {
        content: [{ type: "text", text: header + lines.join("\n\n") }],
      };
    },
  );
}
