import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { registerTools } from "./tools.ts";

// Built once, when the Worker starts. The handler itself holds no request data:
// for every request it calls the factory below, which builds a brand-new
// McpServer, registers the tools and answers that one request. Nothing about a
// request is stored in module scope (MCP 2026-07-28 has no sessions).
const mcpHandler = createMcpHandler(
	() => {
		const server = new McpServer({ name: "learn-mcp-step-03", version: "0.1.0" });
		registerTools(server);
		return server;
	},
	{ route: "/mcp" },
);

export default {
	fetch(request, env, ctx): Promise<Response> | Response {
		const { pathname } = new URL(request.url);
		if (pathname === "/mcp") {
			return mcpHandler(request, env, ctx);
		}
		return new Response("Not found", { status: 404 });
	},
} satisfies ExportedHandler;
