import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { createServer } from "./server.js";
import { log } from "./utils/logger.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const server = createServer(config);
  const transport = new StdioServerTransport();
  await server.connect(transport);
  log("info", "smart-code-agent MCP server started");
}

main().catch((error) => {
  log("error", `Failed to start server: ${error}`);
  process.exit(1);
});
