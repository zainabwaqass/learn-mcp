import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

/**
 * A deliberately badly designed tool, kept only for the comparison in
 * DESIGN.md. It is never registered on the deployed server.
 *
 * What is wrong with it:
 * - The name "do_stuff" says nothing, so a client that searches tools by the
 *   user's words ("note", "save", "delete") never finds it.
 * - There is no description, so the model has to guess when to call it.
 * - One tool does four jobs through a free-text "action", so a harmless read
 *   and a permanent delete share one schema and one set of annotations.
 * - "data" is z.any(): nothing is checked before the handler runs.
 * - No annotations, so the host can't tell that it may delete data.
 * - Notes are kept in a module-level Map, which other Worker copies can't see.
 * - It throws plain errors instead of telling the model what to do next.
 */
const memory = new Map<string, unknown>();

export function registerBadTool(server: McpServer): void {
	server.registerTool(
		"do_stuff",
		{
			inputSchema: z.object({ action: z.string(), data: z.any() }),
		},
		async ({ action, data }) => {
			if (action === "add") memory.set(String(memory.size + 1), data);
			else if (action === "remove") memory.delete(String(data));
			else if (action === "get")
				return { content: [{ type: "text", text: JSON.stringify(memory.get(String(data))) }] };
			else if (action === "list")
				return { content: [{ type: "text", text: JSON.stringify([...memory]) }] };
			else throw new Error("ERR_BAD_ACTION");
			return { content: [{ type: "text", text: "ok" }] };
		},
	);
}
