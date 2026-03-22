import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ProviderRegistry } from "./providers/index.js";
import { CostTracker } from "./cost/tracker.js";
import { registerDelegateTask } from "./tools/delegate-task.js";
import { registerListModels } from "./tools/list-models.js";
import type { AppConfig } from "./types.js";

export function createServer(config: AppConfig): McpServer {
  const registry = new ProviderRegistry();

  for (const providerConfig of config.providers) {
    registry.register(providerConfig);
  }
  registry.setDefaults(config.defaultProvider, config.defaultModel);

  const costTracker = new CostTracker();

  const server = new McpServer({
    name: "smart-code-agent",
    version: "0.1.0",
  });

  registerDelegateTask(server, registry, costTracker, config);
  registerListModels(server, registry);

  return server;
}
