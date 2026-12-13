import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

/** True when `tz` is an IANA time zone the runtime knows, such as "Asia/Karachi". */
function isValidTimeZone(tz: string): boolean {
	try {
		new Intl.DateTimeFormat("en-US", { timeZone: tz });
		return true;
	} catch {
		return false;
	}
}

/**
 * Registers this step's tools on a server. Called once per request, on the
 * fresh McpServer the factory builds, so nothing here outlives a request.
 */
export function registerTools(server: McpServer): void {
	server.registerTool(
		"greet",
		{
			title: "Greet someone",
			description:
				"Return a short, friendly greeting for one person by name. " +
				"Use when the user asks to say hello to or greet someone. " +
				"Does not tell the time; use get_time for that.",
			inputSchema: z.object({
				name: z
					.string()
					.trim()
					.min(1, "name must not be empty")
					.max(100, "name must be at most 100 characters")
					.describe("The name of the person to greet, for example \"Ayesha\"."),
			}),
			annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
		},
		async ({ name }) => ({
			content: [{ type: "text", text: `Hello, ${name}! Welcome to learn-mcp.` }],
		}),
	);

	server.registerTool(
		"get_time",
		{
			title: "Get the current time",
			description:
				"Return the current date and time, in an IANA time zone if one is given " +
				"(for example \"Asia/Karachi\" or \"Europe/London\"), otherwise in UTC. " +
				"Use for questions like \"what time is it in Lahore?\". Does not convert " +
				"times between zones or greet anyone.",
			inputSchema: z.object({
				timezone: z
					.string()
					.refine(isValidTimeZone, {
						message: "timezone must be an IANA name such as \"Asia/Karachi\" or \"UTC\"",
					})
					.optional()
					.describe("IANA time zone name, such as \"Asia/Karachi\". Defaults to UTC."),
			}),
			annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
		},
		async ({ timezone }) => {
			const timeZone = timezone ?? "UTC";
			const now = new Date();
			const formatted = new Intl.DateTimeFormat("en-GB", {
				timeZone,
				dateStyle: "full",
				timeStyle: "long",
			}).format(now);
			return {
				content: [{ type: "text", text: `It is ${formatted} (${timeZone}).` }],
			};
		},
	);
}
