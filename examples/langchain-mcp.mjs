/**
 * LangChain.js + CardMove BaZi / Qi Men / I Ching MCP Adapter example
 *
 * Prerequisites:
 *   npm install @langchain/mcp-adapters @langchain/openai @langchain/langgraph
 *   export OPENAI_API_KEY="sk-..."
 *
 * Run:
 *   node examples/langchain-mcp.mjs
 *
 * Reference: https://nextmove.im/methodology/benchmark
 */
import { MultiServerMCPClient } from "@langchain/mcp-adapters";

const client = new MultiServerMCPClient({
  mcpServers: {
    cardmoveBazi: {
      transport: "stdio",
      command: "npx",
      args: ["-y", "cardmove-bazi-mcp"],
    },
  },
});

const tools = await client.getTools();
console.log("Loaded CardMove deterministic MCP tools:", tools.map((t) => t.name));

// Example direct tool invocation verifying the 2027 Ding-Wei cross-date NYC Li Chun transition:
const baziTool = tools.find((t) => t.name === "calculate_bazi_pillars");
if (baziTool) {
  const result = await baziTool.invoke({
    date: "2027-02-03",
    time: "21:00",
    city: "New York",
  });
  console.log("2027-02-03 21:00 EST New York result:\n", result);
}

await client.close();
