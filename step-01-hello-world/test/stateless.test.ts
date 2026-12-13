import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";

const PROTOCOL_VERSION = "2026-07-28";

interface ToolCallResponse {
	id: number;
	result: { content: { type: string; text: string }[]; isError?: boolean };
}

/** Sends one tools/call for greet, the way an MCP client would. */
async function callGreet(id: number, name: string): Promise<ToolCallResponse> {
	const response = await exports.default.fetch("https://example.com/mcp", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Accept: "application/json, text/event-stream",
			"MCP-Protocol-Version": PROTOCOL_VERSION,
			"Mcp-Method": "tools/call",
			"Mcp-Name": "greet",
		},
		body: JSON.stringify({
			jsonrpc: "2.0",
			id,
			method: "tools/call",
			params: {
				name: "greet",
				arguments: { name },
				// There is no handshake, so every request describes its own client.
				_meta: {
					"io.modelcontextprotocol/protocolVersion": PROTOCOL_VERSION,
					"io.modelcontextprotocol/clientInfo": { name: "stateless-test", version: "1.0.0" },
					"io.modelcontextprotocol/clientCapabilities": {},
				},
			},
		}),
	});
	expect(response.status).toBe(200);
	return response.json<ToolCallResponse>();
}

it("gives each of 20 concurrent greet calls its own name back", async () => {
	const names = Array.from({ length: 20 }, (_, i) => `Person-${i + 1}`);

	// Promise.all starts every call before waiting for any reply. One call at a
	// time would pass even if requests shared state, so it would prove nothing.
	const replies = await Promise.all(names.map((name, i) => callGreet(i, name)));

	replies.forEach((reply, i) => {
		expect(reply.id).toBe(i);
		expect(reply.result.isError).not.toBe(true);
		// Compare the whole text: "Person-1" is also a substring of "Person-10".
		expect(reply.result.content).toEqual([
			{ type: "text", text: `Hello, ${names[i]}! Welcome to learn-mcp.` },
		]);
	});
});
