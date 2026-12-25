import { exports } from "cloudflare:workers";
import { expect } from "vite-plus/test";

const PROTOCOL_VERSION = "2026-07-28";

export interface ToolResult {
	content: { type: string; text: string }[];
	structuredContent?: Record<string, unknown>;
	isError?: boolean;
}

let nextId = 1;

/** Sends one JSON-RPC request to /mcp the way an MCP client would (no handshake). */
export async function rpc<T>(
	method: string,
	params: Record<string, unknown> = {},
	name?: string,
): Promise<T> {
	const id = nextId++;
	const response = await exports.default.fetch("https://example.com/mcp", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Accept: "application/json, text/event-stream",
			"MCP-Protocol-Version": PROTOCOL_VERSION,
			"Mcp-Method": method,
			...(name ? { "Mcp-Name": name } : {}),
		},
		body: JSON.stringify({
			jsonrpc: "2.0",
			id,
			method,
			params: {
				...params,
				_meta: {
					"io.modelcontextprotocol/protocolVersion": PROTOCOL_VERSION,
					"io.modelcontextprotocol/clientInfo": { name: "notes-test", version: "1.0.0" },
					"io.modelcontextprotocol/clientCapabilities": {},
				},
			},
		}),
	});
	expect(response.status).toBe(200);
	const body = await response.json<{ id: number; result: T; error?: unknown }>();
	expect(body.error).toBeUndefined();
	expect(body.id).toBe(id);
	return body.result;
}

export function callTool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
	return rpc<ToolResult>("tools/call", { name, arguments: args }, name);
}
