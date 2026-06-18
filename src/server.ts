import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { loadRegistry } from "./core/registry.js";
import { SymbolServices } from "./core/services.js";

const platformSchema = z
  .enum(["iOS", "iPadOS", "macOS", "watchOS", "tvOS", "visionOS"])
  .optional();

function jsonContent(value: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(value, null, 2),
      },
    ],
  };
}

export async function serveMcp() {
  const registry = loadRegistry();
  const services = new SymbolServices(registry);
  const server = new McpServer({
    name: "sf-symbol-mcp",
    version: "0.1.0",
  });

  server.tool("health_check", "Check SF Symbols MCP server health.", {}, async () =>
    jsonContent(services.health()),
  );

  server.tool(
    "search_symbols",
    "Search real SF Symbol names by name, keyword, category, or product intent.",
    {
      query: z.string().min(1),
      platform: platformSchema,
      minOS: z.string().optional(),
      limit: z.number().int().min(1).max(50).optional(),
    },
    async (input) => jsonContent(services.searchSymbols(input.query, input)),
  );

  server.tool(
    "get_symbol",
    "Get one SF Symbol by exact name and optionally check platform availability.",
    {
      name: z.string().min(1),
      platform: platformSchema,
      minOS: z.string().optional(),
    },
    async (input) => jsonContent(services.getSymbol(input.name, input)),
  );

  server.tool(
    "suggest_symbols",
    "Recommend SF Symbols for a product context while avoiding overly literal or brand-like usage.",
    {
      intent: z.string().min(1),
      product: z.string().optional(),
      screen: z.string().optional(),
      tone: z.string().optional(),
      platform: platformSchema,
      minOS: z.string().optional(),
      limit: z.number().int().min(1).max(20).optional(),
    },
    async (input) => jsonContent(services.suggestSymbols(input)),
  );

  server.tool(
    "validate_symbols",
    "Validate that symbol names exist and optionally match a target platform version.",
    {
      symbols: z.array(z.string().min(1)).min(1),
      platform: platformSchema,
      minOS: z.string().optional(),
    },
    async (input) => jsonContent(services.validateSymbols(input.symbols, input)),
  );

  server.tool(
    "usage_snippet",
    "Generate SwiftUI or UIKit usage code for an SF Symbol name.",
    {
      name: z.string().min(1),
      framework: z.enum(["SwiftUI", "UIKit"]),
      renderingMode: z
        .enum(["monochrome", "hierarchical", "palette", "multicolor"])
        .optional(),
      foregroundStyle: z.string().optional(),
    },
    async (input) => jsonContent(services.usageSnippet(input)),
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}
