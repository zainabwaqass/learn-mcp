import { createExecutionContext } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { expect } from "vite-plus/test";
import worker from "../src/index.ts";

const PROTOCOL_VERSION = "2026-07-28";

export interface ToolResult {
	content: { type: string; text: string }[];
	structuredContent?: Record<string, unknown>;
	isError?: boolean;
}

interface RpcMessage<T = unknown> {
	id?: number;
	method?: string;
	result?: T;
	error?: { code: number; message: string };
}

type Send = (request: Request<unknown, IncomingRequestCfProperties>) => Promise<Response>;

/** The normal path: each call is its own request to the Worker, as in production. */
const asRequest: Send = (request) => exports.default.fetch(request);

/**
 * Calls the Worker's fetch inside the test's own context. Only the listen-stream
 * test needs it: Workers won't let a test read a stream that a different request
 * writes to. (For a real client the runtime reads the stream, so that works.)
 */
export const inTestContext: Send = async (request) =>
	worker.fetch(request, env, createExecutionContext());

let nextId = 1;

/** Posts one JSON-RPC request to /mcp the way an MCP client would (no handshake). */
async function post(
	method: string,
	params: Record<string, unknown>,
	name?: string,
	send: Send = asRequest,
): Promise<{ id: number; response: Response }> {
	const id = nextId++;
	const request = new Request<unknown, IncomingRequestCfProperties>("https://example.com/mcp", {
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
	return { id, response: await send(request) };
}

/** Sends a request that should succeed, and returns its result. */
export async function rpc<T>(
	method: string,
	params: Record<string, unknown> = {},
	name?: string,
	send?: Send,
): Promise<T> {
	const { id, response } = await post(method, params, name, send);
	expect(response.status).toBe(200);
	const body = await response.json<RpcMessage<T>>();
	expect(body.error).toBeUndefined();
	expect(body.id).toBe(id);
	return body.result as T;
}

/** Sends a request that should fail with a protocol error, and returns that error. */
export async function rpcError(
	method: string,
	params: Record<string, unknown>,
	name?: string,
): Promise<{ code: number; message: string }> {
	const { response } = await post(method, params, name);
	const body = await response.json<RpcMessage>();
	if (!body.error) throw new Error(`${method} should have failed`);
	return body.error;
}

export function callTool(
	name: string,
	args: Record<string, unknown>,
	send?: Send,
): Promise<ToolResult> {
	return rpc<ToolResult>("tools/call", { name, arguments: args }, name, send);
}

/**
 * Opens a subscriptions/listen stream for resource list changes. `next` returns
 * the next notification's method, or null if none arrives within `waitMs`.
 */
export async function listenForResourceChanges() {
	const { response } = await post(
		"subscriptions/listen",
		{ notifications: { resourcesListChanged: true } },
		undefined,
		inTestContext,
	);
	expect(response.status).toBe(200);
	const reader = response.body!.getReader();
	const decoder = new TextDecoder();
	const queue: string[] = [];
	let wake = () => {};
	const pump = (async () => {
		let buffer = "";
		for (;;) {
			const { value, done } = await reader.read();
			if (done) return;
			buffer += decoder.decode(value, { stream: true });
			const lines = buffer.split("\n");
			buffer = lines.pop() ?? "";
			for (const line of lines) {
				if (!line.startsWith("data:")) continue;
				const { method } = JSON.parse(line.slice(5)) as RpcMessage;
				if (method) queue.push(method);
			}
			wake();
		}
	})();
	return {
		async next(waitMs = 2000): Promise<string | null> {
			const deadline = Date.now() + waitMs;
			while (queue.length === 0 && Date.now() < deadline) {
				await new Promise<void>((resolve) => {
					wake = resolve;
					setTimeout(resolve, Math.max(1, deadline - Date.now()));
				});
			}
			return queue.shift() ?? null;
		},
		async close(): Promise<void> {
			await reader.cancel();
			await pump;
		},
	};
}
